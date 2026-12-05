import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  ApproveContractorEngagementScopeInput, ContractorEngagementAccessRepository,
  ContractorEngagementAccessRequest, RequestContractorEngagementAccessInput,
} from '../application/contractor-engagement-access.ts';
import { workerAccessIsActive } from './postgres-worker-access-separation-repository.ts';

export class PostgresContractorEngagementAccessRepository implements ContractorEngagementAccessRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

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
