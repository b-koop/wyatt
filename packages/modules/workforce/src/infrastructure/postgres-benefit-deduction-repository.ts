import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  ApplyBenefitDeductionInput, AuthorizeBenefitDeductionInput, BenefitDeductionHold, BenefitDeductionRepository, BenefitDeductionResult,
} from '../application/benefit-deduction.ts';
import { electionNeedsConfirmation } from './postgres-employee-enrollment-repository.ts';

type DeductionRow = ApplyBenefitDeductionInput & AuthorizeBenefitDeductionInput & {
  outcome: BenefitDeductionResult['outcome'];
  appliedAmountMinor: number | null;
};

const resultColumns = sql`
  result.instruction_id AS "instructionId", instruction.election_id AS "electionId",
  result.period_start::text AS "periodStart", result.period_end::text AS "periodEnd",
  instruction.effective_on::text AS "effectiveOn", instruction.amount_minor AS "amountMinor",
  instruction.currency, result.outcome, result.applied_amount_minor AS "appliedAmountMinor"
`;

export class PostgresBenefitDeductionRepository implements BenefitDeductionRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async authorize(context: ExecutionContext, input: AuthorizeBenefitDeductionInput): Promise<string | undefined> {
    const result = await this.transaction.execute<{ id: string }>(sql`
      INSERT INTO workforce.benefit_deduction_instructions
        (organization_id, election_id, amount_minor, currency, effective_on, authorized_at, authorized_by)
      SELECT election.organization_id, election.id, ${input.amountMinor}, ${input.currency},
        ${input.effectiveOn}::date, ${context.now}, ${context.principal.id}
      FROM workforce.employee_enrollment_elections election
      JOIN workforce.employee_enrollment_offers offer
        ON offer.organization_id = election.organization_id AND offer.id = election.enrollment_id
      JOIN workforce.employee_profile_account_links link
        ON link.organization_id = offer.organization_id AND link.employee_profile_id = offer.employee_profile_id
      WHERE election.organization_id = ${context.organizationId}::uuid AND election.id = ${input.electionId}::uuid
        AND link.employee_principal_id <> ${context.principal.id}
        AND election.submitted_at <= ${context.now} AND ${input.effectiveOn}::date >= offer.election_effective_on
        AND NOT (${electionNeedsConfirmation})
      ON CONFLICT DO NOTHING
      RETURNING id
    `);
    return result.rows[0]?.id;
  }

  async apply(context: ExecutionContext, input: ApplyBenefitDeductionInput): Promise<BenefitDeductionResult | undefined> {
    const result = await this.transaction.execute<Readonly<DeductionRow>>(sql`
      WITH result AS (
        INSERT INTO workforce.benefit_deduction_results
          (organization_id, instruction_id, period_start, period_end, outcome, applied_amount_minor, recorded_at, recorded_by)
        SELECT organization_id, id, ${input.periodStart}::date, ${input.periodEnd}::date,
          CASE WHEN effective_on > ${input.periodEnd}::date THEN 'held' ELSE 'applied' END,
          CASE WHEN effective_on <= ${input.periodEnd}::date THEN amount_minor END,
          ${context.now}, ${context.principal.id}
        FROM workforce.benefit_deduction_instructions
        WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.instructionId}::uuid
          AND authorized_at <= ${context.now}
        ON CONFLICT DO NOTHING
        RETURNING organization_id, instruction_id, period_start, period_end, outcome, applied_amount_minor
      )
      SELECT ${resultColumns}
      FROM result
      JOIN workforce.benefit_deduction_instructions instruction
        ON instruction.organization_id = result.organization_id AND instruction.id = result.instruction_id
    `);
    return result.rows[0] ? toResult(result.rows[0]) : this.findResult(context, input);
  }

  async findInstruction(context: ExecutionContext, instructionId: string) {
    const result = await this.transaction.execute<Readonly<AuthorizeBenefitDeductionInput> & { authorizedOn: string }>(sql`
      SELECT election_id AS "electionId", amount_minor AS "amountMinor", currency, effective_on::text AS "effectiveOn",
        (authorized_at AT TIME ZONE 'UTC')::date::text AS "authorizedOn"
      FROM workforce.benefit_deduction_instructions
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${instructionId}::uuid AND authorized_at <= ${context.now}
    `);
    return result.rows[0];
  }

  async listOwnHolds(context: ExecutionContext): Promise<BenefitDeductionHold[]> {
    const result = await this.transaction.execute<Readonly<BenefitDeductionHold>>(sql`
      SELECT instruction.id AS "instructionId", instruction.election_id AS "electionId",
        instruction.effective_on::text AS "effectiveOn", instruction.authorized_by AS "ownerPrincipalId",
        held.period_start::text AS "periodStart", held.period_end::text AS "periodEnd",
        'instruction_not_effective' AS reason, 'review_effective_date' AS "nextAction"
      FROM workforce.benefit_deduction_results held
      JOIN workforce.benefit_deduction_instructions instruction
        ON instruction.organization_id = held.organization_id AND instruction.id = held.instruction_id
      WHERE held.organization_id = ${context.organizationId}::uuid AND held.outcome = 'held'
        AND instruction.authorized_by = ${context.principal.id}
        AND NOT EXISTS (
          SELECT 1 FROM workforce.benefit_deduction_results applied
          WHERE applied.organization_id = held.organization_id AND applied.instruction_id = held.instruction_id
            AND applied.outcome = 'applied'
        )
      ORDER BY instruction.effective_on, instruction.id, held.period_start
    `);
    return result.rows;
  }

  async findResult(context: ExecutionContext, input: ApplyBenefitDeductionInput): Promise<BenefitDeductionResult | undefined> {
    const result = await this.transaction.execute<Readonly<DeductionRow>>(sql`
      SELECT ${resultColumns}
      FROM workforce.benefit_deduction_results result
      JOIN workforce.benefit_deduction_instructions instruction
        ON instruction.organization_id = result.organization_id AND instruction.id = result.instruction_id
      WHERE result.organization_id = ${context.organizationId}::uuid AND result.instruction_id = ${input.instructionId}::uuid
        AND result.period_start = ${input.periodStart}::date AND result.period_end = ${input.periodEnd}::date
    `);
    return result.rows[0] && toResult(result.rows[0]);
  }
}

function toResult(row: DeductionRow): BenefitDeductionResult {
  const { appliedAmountMinor, outcome, ...record } = row;
  return outcome === 'applied' && appliedAmountMinor !== null
    ? { ...record, outcome, appliedAmountMinor }
    : { ...record, outcome: 'held', holdReason: 'instruction_not_effective' };
}
