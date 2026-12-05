import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  ContractorOnboardingStartChangeRepository, ContractorStartChangeFollowup, RecordContractorStartChangeInput, ReportContractorStartChangeInput,
} from '../application/contractor-onboarding-start-change.ts';

export class PostgresContractorOnboardingStartChangeRepository implements ContractorOnboardingStartChangeRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async recordAgreement(context: ExecutionContext, input: RecordContractorStartChangeInput) {
    const result = await this.transaction.execute(sql`
      INSERT INTO onboarding.contractor_onboarding_start_changes
        (organization_id, onboarding_id, agreed_start, instructions_required, amendment_required, agreed_at, recorded_by)
      SELECT organization_id, id, ${input.agreedStart}::date, ${input.instructionsRequired}, ${input.amendmentRequired},
        ${context.now}, ${context.principal.id}
      FROM onboarding.contractor_onboardings
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.onboardingId}::uuid
        AND start_date <> ${input.agreedStart}::date
      ON CONFLICT DO NOTHING RETURNING onboarding_id
    `);
    return result.rows.length > 0;
  }

  async report(context: ExecutionContext, input: ReportContractorStartChangeInput) {
    const result = await this.transaction.execute<ContractorStartChangeFollowup>(sql`
      UPDATE onboarding.contractor_onboarding_start_changes change
      SET reported_at = coalesce(change.reported_at, ${context.now})
      FROM onboarding.contractor_onboardings record
      WHERE change.organization_id = ${context.organizationId}::uuid AND change.onboarding_id = ${input.onboardingId}::uuid
        AND change.agreed_start = ${input.agreedStart}::date AND change.agreed_at <= ${context.now}
        AND (change.reported_at IS NULL OR change.reported_at <= ${context.now})
        AND record.organization_id = change.organization_id AND record.id = change.onboarding_id
        AND record.contractor_principal_id = ${context.principal.id}
      RETURNING change.onboarding_id AS "onboardingId", to_char(change.agreed_start, 'YYYY-MM-DD') AS "agreedStart",
        CASE WHEN change.instructions_required THEN 'outstanding' ELSE 'not_required' END AS instructions,
        CASE WHEN change.amendment_required THEN 'outstanding' ELSE 'not_required' END AS amendment
    `);
    return result.rows[0];
  }
}
