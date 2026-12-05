import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  OpenRetirementContributionDiscrepancyInput, RetirementContributionCorrectionStatus,
  RetirementContributionDiscrepancy, RetirementContributionReconciliationRepository,
} from '../application/retirement-contribution-reconciliation.ts';

const correctionStatus = sql`
  CASE WHEN correction.withholding_id IS NULL THEN 'investigation_pending' ELSE 'correction_confirmed' END AS status
`;

export class PostgresRetirementContributionReconciliationRepository implements RetirementContributionReconciliationRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async open(context: ExecutionContext, input: OpenRetirementContributionDiscrepancyInput): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      INSERT INTO workforce.retirement_contribution_discrepancies
        (organization_id, withholding_id, observed_amount_minor, observation_reference, investigator_principal_id, opened_at, opened_by)
      SELECT organization_id, id, ${input.observedAmountMinor}::integer, ${input.observationReference},
        ${input.investigatorPrincipalId}, ${context.now}, ${context.principal.id}
      FROM workforce.retirement_withholdings
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.withholdingId}::uuid
        AND withheld_at <= ${context.now} AND amount_minor IS DISTINCT FROM ${input.observedAmountMinor}::integer
      ON CONFLICT DO NOTHING
      RETURNING withholding_id
    `);
    return result.rows.length > 0;
  }

  async confirm(context: ExecutionContext, withholdingId: string): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      INSERT INTO workforce.retirement_contribution_corrections (organization_id, withholding_id, confirmed_by, confirmed_at)
      SELECT discrepancy.organization_id, discrepancy.withholding_id, ${context.principal.id}, ${context.now}
      FROM workforce.retirement_contribution_discrepancies discrepancy
      JOIN workforce.retirement_deposit_receipts receipt USING (organization_id, withholding_id)
      WHERE discrepancy.organization_id = ${context.organizationId}::uuid AND discrepancy.withholding_id = ${withholdingId}::uuid
        AND discrepancy.investigator_principal_id = ${context.principal.id}
        AND receipt.deposited_at BETWEEN discrepancy.opened_at AND ${context.now}
      ON CONFLICT DO NOTHING
      RETURNING withholding_id
    `);
    return result.rows.length > 0;
  }

  async findForPayroll(context: ExecutionContext, withholdingId: string): Promise<RetirementContributionDiscrepancy | undefined> {
    const result = await this.transaction.execute<Omit<RetirementContributionDiscrepancy, 'confirmedDepositReference'> & {
      confirmedDepositReference: string | null;
    }>(sql`
      SELECT discrepancy.withholding_id AS "withholdingId", discrepancy.observed_amount_minor AS "observedAmountMinor",
        discrepancy.observation_reference AS "observationReference", discrepancy.investigator_principal_id AS "investigatorPrincipalId",
        withholding.amount_minor AS "expectedAmountMinor", receipt.deposit_reference AS "confirmedDepositReference", ${correctionStatus}
      FROM workforce.retirement_contribution_discrepancies discrepancy
      JOIN workforce.retirement_withholdings withholding
        ON withholding.organization_id = discrepancy.organization_id AND withholding.id = discrepancy.withholding_id
      LEFT JOIN workforce.retirement_contribution_corrections correction
        ON correction.organization_id = discrepancy.organization_id AND correction.withholding_id = discrepancy.withholding_id
      LEFT JOIN workforce.retirement_deposit_receipts receipt
        ON receipt.organization_id = correction.organization_id AND receipt.withholding_id = correction.withholding_id
      WHERE discrepancy.organization_id = ${context.organizationId}::uuid AND discrepancy.withholding_id = ${withholdingId}::uuid
    `);
    if (!result.rows[0]) return undefined;
    const { confirmedDepositReference, ...record } = result.rows[0];
    return confirmedDepositReference ? { ...record, confirmedDepositReference } : record;
  }

  async findOwn(context: ExecutionContext, withholdingId: string): Promise<RetirementContributionCorrectionStatus | undefined> {
    const result = await this.transaction.execute<Readonly<RetirementContributionCorrectionStatus>>(sql`
      SELECT discrepancy.withholding_id AS "withholdingId", ${correctionStatus}
      FROM workforce.retirement_contribution_discrepancies discrepancy
      JOIN workforce.retirement_withholdings withholding
        ON withholding.organization_id = discrepancy.organization_id AND withholding.id = discrepancy.withholding_id
      JOIN workforce.employee_enrollment_elections election
        ON election.organization_id = withholding.organization_id AND election.id = withholding.election_id
      JOIN workforce.employee_enrollment_offers offer
        ON offer.organization_id = election.organization_id AND offer.id = election.enrollment_id
      JOIN workforce.employee_profile_account_links link
        ON link.organization_id = offer.organization_id AND link.employee_profile_id = offer.employee_profile_id
      LEFT JOIN workforce.retirement_contribution_corrections correction
        ON correction.organization_id = discrepancy.organization_id AND correction.withholding_id = discrepancy.withholding_id
      WHERE discrepancy.organization_id = ${context.organizationId}::uuid AND discrepancy.withholding_id = ${withholdingId}::uuid
        AND link.employee_principal_id = ${context.principal.id} AND link.linked_at <= ${context.now}
    `);
    return result.rows[0];
  }
}
