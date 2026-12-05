import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  RegisterRetirementDeferralTermsInput, RetirementDeferralChange, RetirementDeferralRepository, SubmitRetirementDeferralChangeInput,
} from '../application/retirement-deferral.ts';

const electionOffer = sql`
  JOIN workforce.employee_enrollment_offers offer
    ON offer.organization_id = election.organization_id AND offer.id = election.enrollment_id
  JOIN workforce.employee_profile_account_links link
    ON link.organization_id = offer.organization_id AND link.employee_profile_id = offer.employee_profile_id
`;

const receiptColumns = sql`
  change.election_id AS "electionId", change.effective_payroll_date::text AS "effectivePayrollDate",
  change.rate_basis_points AS "rateBasisPoints", terms.max_rate_basis_points AS "maxRateBasisPoints",
  terms.tax_treatment AS "taxTreatment", terms.policy_reference AS "policyReference", 'recorded' AS status
`;

export class PostgresRetirementDeferralRepository implements RetirementDeferralRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async register(context: ExecutionContext, input: RegisterRetirementDeferralTermsInput): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      INSERT INTO workforce.retirement_deferral_terms
        (organization_id, election_id, effective_payroll_date, max_rate_basis_points,
          tax_treatment, policy_reference, recorded_by, recorded_at)
      SELECT election.organization_id, election.id, ${input.effectivePayrollDate}::date, ${input.maxRateBasisPoints},
        ${input.taxTreatment}, ${input.policyReference}, ${context.principal.id}, ${context.now}
      FROM workforce.employee_enrollment_elections election
      ${electionOffer}
      WHERE election.organization_id = ${context.organizationId}::uuid AND election.id = ${input.electionId}::uuid
        AND link.employee_principal_id <> ${context.principal.id} AND election.submitted_at <= ${context.now}
        AND offer.confirmation_required = false AND ${input.effectivePayrollDate}::date >= offer.election_effective_on
        AND ${input.effectivePayrollDate}::date >= ${context.now.toISOString().slice(0, 10)}::date
        AND NOT EXISTS (
          SELECT 1 FROM jsonb_array_elements(offer.options) AS item(option)
          WHERE option ->> 'code' = election.option_code AND option ? 'dependentEvidenceRequirement'
        )
      ON CONFLICT DO NOTHING
      RETURNING election_id
    `);
    return result.rows.length > 0;
  }

  async submit(context: ExecutionContext, input: SubmitRetirementDeferralChangeInput): Promise<RetirementDeferralChange | undefined> {
    const result = await this.transaction.execute<Readonly<RetirementDeferralChange>>(sql`
      WITH change AS (
        INSERT INTO workforce.retirement_deferral_changes
          (organization_id, election_id, effective_payroll_date, rate_basis_points, submitted_at)
        SELECT terms.organization_id, terms.election_id, terms.effective_payroll_date, ${input.rateBasisPoints}, ${context.now}
        FROM workforce.retirement_deferral_terms terms
        JOIN workforce.employee_enrollment_elections election
          ON election.organization_id = terms.organization_id AND election.id = terms.election_id
        ${electionOffer}
        WHERE terms.organization_id = ${context.organizationId}::uuid AND terms.election_id = ${input.electionId}::uuid
          AND terms.effective_payroll_date = ${input.effectivePayrollDate}::date
          AND terms.recorded_at <= ${context.now} AND terms.effective_payroll_date >= ${context.now.toISOString().slice(0, 10)}::date
          AND terms.tax_treatment = ${input.taxTreatment} AND ${input.rateBasisPoints} <= terms.max_rate_basis_points
          AND link.employee_principal_id = ${context.principal.id} AND link.linked_at <= ${context.now}
        ON CONFLICT DO NOTHING
        RETURNING organization_id, election_id, effective_payroll_date, rate_basis_points
      )
      SELECT ${receiptColumns}
      FROM change JOIN workforce.retirement_deferral_terms terms USING (organization_id, election_id, effective_payroll_date)
    `);
    return result.rows[0];
  }

  async findOwn(context: ExecutionContext, input: Parameters<RetirementDeferralRepository['findOwn']>[1]): Promise<RetirementDeferralChange | undefined> {
    const result = await this.transaction.execute<Readonly<RetirementDeferralChange>>(sql`
      SELECT ${receiptColumns}
      FROM workforce.retirement_deferral_changes change
      JOIN workforce.retirement_deferral_terms terms USING (organization_id, election_id, effective_payroll_date)
      JOIN workforce.employee_enrollment_elections election
        ON election.organization_id = change.organization_id AND election.id = change.election_id
      ${electionOffer}
      WHERE change.organization_id = ${context.organizationId}::uuid AND change.election_id = ${input.electionId}::uuid
        AND change.effective_payroll_date = ${input.effectivePayrollDate}::date
        AND link.employee_principal_id = ${context.principal.id} AND link.linked_at <= ${context.now}
    `);
    return result.rows[0];
  }
}
