import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  RecordRetirementDepositInput, RecordRetirementWithholdingInput, RetirementContribution, RetirementDepositRepository,
} from '../application/retirement-deposit.ts';

export class PostgresRetirementDepositRepository implements RetirementDepositRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async recordWithholding(context: ExecutionContext, input: RecordRetirementWithholdingInput): Promise<string | undefined> {
    const result = await this.transaction.execute<{ id: string }>(sql`
      INSERT INTO workforce.retirement_withholdings
        (organization_id, election_id, effective_payroll_date, period_start, period_end,
          payroll_reference, amount_minor, withheld_at, segregation_ready_at, recorded_by)
      SELECT organization_id, election_id, effective_payroll_date, ${input.periodStart}::date, ${input.periodEnd}::date,
        ${input.payrollReference}, ${input.amountMinor}, ${context.now}, ${input.segregationReadyAt}::timestamptz, ${context.principal.id}
      FROM workforce.retirement_deferral_changes
      WHERE organization_id = ${context.organizationId}::uuid AND election_id = ${input.electionId}::uuid
        AND effective_payroll_date = ${input.effectivePayrollDate}::date
        AND effective_payroll_date <= ${context.now.toISOString().slice(0, 10)}::date
        AND submitted_at <= ${context.now} AND rate_basis_points > 0
      ON CONFLICT DO NOTHING
      RETURNING id
    `);
    return result.rows[0]?.id;
  }

  async recordDeposit(context: ExecutionContext, input: RecordRetirementDepositInput): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      INSERT INTO workforce.retirement_deposit_receipts
        (organization_id, withholding_id, deposit_reference, deposited_at, recorded_by)
      SELECT organization_id, id, ${input.depositReference}, ${input.depositedAt}::timestamptz, ${context.principal.id}
      FROM workforce.retirement_withholdings
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.withholdingId}::uuid
        AND amount_minor = ${input.amountMinor} AND segregation_ready_at <= ${input.depositedAt}::timestamptz
      ON CONFLICT DO NOTHING
      RETURNING withholding_id
    `);
    return result.rows.length > 0;
  }

  async findContribution(context: ExecutionContext, withholdingId: string): Promise<RetirementContribution | undefined> {
    const result = await this.transaction.execute<{
      withholdingId: string; electionId: string; effectivePayrollDate: string; periodStart: string; periodEnd: string;
      employeeProfileId: string; amountMinor: number; payrollReference: string; withheldAt: string;
      segregationReadyAt: string; depositReference: string | null; depositedAt: string | null;
    }>(sql`
      SELECT withholding.id AS "withholdingId", withholding.election_id AS "electionId",
        withholding.effective_payroll_date::text AS "effectivePayrollDate",
        withholding.period_start::text AS "periodStart", withholding.period_end::text AS "periodEnd",
        offer.employee_profile_id AS "employeeProfileId", withholding.amount_minor AS "amountMinor",
        withholding.payroll_reference AS "payrollReference", withholding.withheld_at AS "withheldAt",
        withholding.segregation_ready_at AS "segregationReadyAt", receipt.deposit_reference AS "depositReference",
        receipt.deposited_at AS "depositedAt"
      FROM workforce.retirement_withholdings withholding
      JOIN workforce.employee_enrollment_elections election
        ON election.organization_id = withholding.organization_id AND election.id = withholding.election_id
      JOIN workforce.employee_enrollment_offers offer
        ON offer.organization_id = election.organization_id AND offer.id = election.enrollment_id
      LEFT JOIN workforce.retirement_deposit_receipts receipt
        ON receipt.organization_id = withholding.organization_id AND receipt.withholding_id = withholding.id
      WHERE withholding.organization_id = ${context.organizationId}::uuid AND withholding.id = ${withholdingId}::uuid
    `);
    if (!result.rows[0]) return undefined;
    const { withheldAt, segregationReadyAt, depositedAt, depositReference, ...fields } = result.rows[0];
    const contribution = {
      ...fields, withheldAt: new Date(withheldAt), segregationReadyAt: new Date(segregationReadyAt), currency: 'USD' as const,
    };
    return depositedAt && depositReference
      ? { ...contribution, status: 'deposited', depositReference, depositedAt: new Date(depositedAt) }
      : { ...contribution, status: 'pending_deposit' };
  }
}
