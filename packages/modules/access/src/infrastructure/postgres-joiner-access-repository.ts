import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  AuthorizeJoinerStartInput, JoinerAccessRepository, JoinerAccessRequest, RequestJoinerAccessInput,
} from '../application/joiner-access.ts';

export class PostgresJoinerAccessRepository implements JoinerAccessRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async authorizeStart(context: ExecutionContext, input: AuthorizeJoinerStartInput) {
    const result = await this.transaction.execute(sql`
      INSERT INTO access.authorized_joiner_starts (organization_id, joiner_principal_id, starts_at, authorized_by, authorized_at)
      VALUES (${context.organizationId}::uuid, ${input.joinerPrincipalId}, ${input.startsAt}, ${context.principal.id}, ${context.now})
      ON CONFLICT (organization_id, joiner_principal_id) DO NOTHING
      RETURNING joiner_principal_id
    `);
    return result.rows.length > 0;
  }

  async request(context: ExecutionContext, input: RequestJoinerAccessInput) {
    const result = await this.transaction.execute<{ id: string }>(sql`
      INSERT INTO access.joiner_access_requests
        (organization_id, joiner_principal_id, requester_principal_id, entitlement, requested_at)
      SELECT organization_id, joiner_principal_id, ${context.principal.id}, ${input.entitlement}, ${context.now}
      FROM access.authorized_joiner_starts
      WHERE organization_id = ${context.organizationId}::uuid AND joiner_principal_id = ${input.joinerPrincipalId}
        AND authorized_at <= ${context.now}
      RETURNING id
    `);
    return result.rows[0]?.id;
  }

  async approve(context: ExecutionContext, id: string) {
    const result = await this.transaction.execute(sql`
      UPDATE access.joiner_access_requests
      SET approved_at = ${context.now}, approved_by = ${context.principal.id}
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${id}::uuid
        AND requester_principal_id <> ${context.principal.id} AND joiner_principal_id <> ${context.principal.id}
        AND requested_at <= ${context.now} AND approved_at IS NULL
      RETURNING id
    `);
    return result.rows.length > 0;
  }

  async provision(context: ExecutionContext, id: string) {
    const result = await this.transaction.execute<{ status: 'provisioned' | 'start_not_reached' }>(sql`
      UPDATE access.joiner_access_requests request
      SET provisioned_at = CASE WHEN start.starts_at <= ${context.now} THEN coalesce(request.provisioned_at, ${context.now})
          ELSE request.provisioned_at END,
        provisioned_by = CASE WHEN start.starts_at <= ${context.now} THEN coalesce(request.provisioned_by, ${context.principal.id})
          ELSE request.provisioned_by END,
        last_failed_at = CASE WHEN start.starts_at > ${context.now} THEN ${context.now} ELSE request.last_failed_at END
      FROM access.authorized_joiner_starts start
      WHERE request.organization_id = ${context.organizationId}::uuid AND request.id = ${id}::uuid
        AND start.organization_id = request.organization_id AND start.joiner_principal_id = request.joiner_principal_id
        AND request.approved_at <= ${context.now} AND (request.provisioned_at IS NULL OR request.provisioned_at <= ${context.now})
      RETURNING CASE WHEN request.provisioned_at IS NOT NULL THEN 'provisioned' ELSE 'start_not_reached' END AS status
    `);
    return result.rows[0]?.status;
  }

  async findOwnRequest(context: ExecutionContext, id: string) {
    const result = await this.transaction.execute<JoinerAccessRequest>(sql`
      SELECT id AS "requestId", entitlement,
        CASE WHEN provisioned_at <= ${context.now} THEN 'provisioned'
          WHEN last_failed_at <= ${context.now} THEN 'start_not_reached'
          WHEN approved_at <= ${context.now} THEN 'approved' ELSE 'pending_approval' END AS status
      FROM access.joiner_access_requests
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${id}::uuid
        AND requester_principal_id = ${context.principal.id} AND requested_at <= ${context.now}
    `);
    return result.rows[0];
  }

  async listOwnEntitlements(context: ExecutionContext) {
    const result = await this.transaction.execute<{ entitlement: string }>(sql`
      SELECT DISTINCT entitlement FROM access.joiner_access_requests
      WHERE organization_id = ${context.organizationId}::uuid AND joiner_principal_id = ${context.principal.id}
        AND provisioned_at <= ${context.now}
      ORDER BY entitlement
    `);
    return result.rows.map(row => row.entitlement);
  }
}
