import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  ApproveContractorEngagementScopeInput, ContractorEngagementAccessRepository,
  ContractorEngagementAccessRequest, ContractorEngagementAccessReview, SubmitContractorEngagementAccessReviewInput, RequestContractorEngagementAccessInput,
} from '../application/contractor-engagement-access.ts';
import { PostgresJoinerAccessRepository } from './postgres-joiner-access-repository.ts';
import { workerAccessIsActive } from './postgres-worker-access-separation-repository.ts';

export class PostgresContractorEngagementAccessRepository implements ContractorEngagementAccessRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async submitReview(context: ExecutionContext, input: SubmitContractorEngagementAccessReviewInput) {
    const current = await new PostgresJoinerAccessRepository(this.transaction).listEntitlements(context, input.contractorPrincipalId);
    const result = await this.transaction.execute<ContractorEngagementAccessReview>(sql`
      WITH current_access AS (
        SELECT value AS entitlement FROM jsonb_array_elements_text(${JSON.stringify(current)}::jsonb)
      ), approved AS (
        SELECT scope.entitlement FROM access.contractor_engagement_scopes scope
        WHERE scope.organization_id = ${context.organizationId}::uuid
          AND scope.contractor_principal_id = ${input.contractorPrincipalId}
          AND scope.work_purpose = ${input.revisedWorkPurpose}
          AND scope.approved_at <= ${context.now} AND scope.ends_at > ${context.now}
          AND scope.id IN (SELECT value::uuid FROM jsonb_array_elements_text(${JSON.stringify(input.approvedScopeIds)}::jsonb))
      )
      INSERT INTO access.contractor_engagement_access_reviews
        (organization_id, contractor_principal_id, change_reference, revised_work_purpose, retained, flagged, submitted_at, submitted_by)
      SELECT ${context.organizationId}::uuid, ${input.contractorPrincipalId}, ${input.changeReference}, ${input.revisedWorkPurpose},
        ARRAY(SELECT entitlement FROM current_access INTERSECT SELECT entitlement FROM approved ORDER BY entitlement),
        ARRAY(SELECT entitlement FROM current_access EXCEPT SELECT entitlement FROM approved ORDER BY entitlement),
        ${context.now}, ${context.principal.id}
      WHERE (SELECT count(*) FROM approved) = ${input.approvedScopeIds.length}
      ON CONFLICT (organization_id, contractor_principal_id, change_reference) DO NOTHING
      RETURNING revised_work_purpose AS "revisedWorkPurpose", retained, flagged
    `);
    return result.rows[0];
  }

  async approve(context: ExecutionContext, input: ApproveContractorEngagementScopeInput) {
    const result = await this.transaction.execute<{ id: string }>(sql`
      INSERT INTO access.contractor_engagement_scopes
        (organization_id, contractor_principal_id, entitlement, work_purpose, approved_at, approved_by, ends_at)
      VALUES (${context.organizationId}::uuid, ${input.contractorPrincipalId}, ${input.entitlement},
        ${input.workPurpose}, ${context.now}, ${context.principal.id}, ${input.endsAt})
      RETURNING id
    `);
    return result.rows[0]!.id;
  }

  async request(context: ExecutionContext, input: RequestContractorEngagementAccessInput): Promise<ContractorEngagementAccessRequest | undefined> {
    const result = await this.transaction.execute<{ scopeId: string; entitlement: string; workPurpose: string; endsAt: Date | string }>(sql`
      WITH matched_scope AS (
        SELECT scope.*
        FROM access.contractor_engagement_scopes scope
        WHERE scope.organization_id = ${context.organizationId}::uuid AND scope.id = ${input.scopeId}::uuid
          AND scope.contractor_principal_id = ${context.principal.id} AND scope.entitlement = ${input.entitlement}
          AND scope.approved_at <= ${context.now} AND scope.ends_at > ${context.now}
          AND ${workerAccessIsActive(context.organizationId, context.principal.id, context.now)}
      ), recorded AS (
        INSERT INTO access.contractor_engagement_requests (organization_id, scope_id, requested_at)
        SELECT organization_id, id, ${context.now} FROM matched_scope
        ON CONFLICT (organization_id, scope_id) DO NOTHING
      )
      SELECT id AS "scopeId", entitlement, work_purpose AS "workPurpose", ends_at AS "endsAt" FROM matched_scope
    `);
    const row = result.rows[0];
    return row && { ...row, endsAt: new Date(row.endsAt), approvalStatus: 'pending' };
  }
}
