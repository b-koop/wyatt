import { workerAccessIsActive } from './postgres-worker-access-separation-repository.ts';
import type { MoverAccessReconciliation, MoverAccessRepository, RecordApprovedMoverAccessChangeInput } from '../application/mover-access.ts';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  AuthorizeJoinerStartInput, JoinerAccessRepository, JoinerAccessRequest, RequestJoinerAccessInput, ReviewJoinerProvisioningFailureInput,
} from '../application/joiner-access.ts';

export class PostgresJoinerAccessRepository implements JoinerAccessRepository, MoverAccessRepository {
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
        AND ${workerAccessIsActive(context.organizationId, input.joinerPrincipalId, context.now)}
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
        last_failed_at = CASE WHEN start.starts_at > ${context.now} THEN coalesce(request.last_failed_at, ${context.now}) ELSE request.last_failed_at END
      FROM access.authorized_joiner_starts start
      WHERE request.organization_id = ${context.organizationId}::uuid AND request.id = ${id}::uuid
        AND start.organization_id = request.organization_id AND start.joiner_principal_id = request.joiner_principal_id
        AND request.approved_at <= ${context.now} AND request.denied_at IS NULL
        AND ${workerAccessIsActive(context.organizationId, sql`request.joiner_principal_id`, context.now)}
        AND (request.recovery_owner_principal_id IS NULL OR (request.recovery_owner_principal_id = ${context.principal.id}
          AND request.reviewed_at <= ${context.now}))
        AND (request.provisioned_at IS NULL OR request.provisioned_at <= ${context.now})
      RETURNING CASE WHEN request.provisioned_at IS NOT NULL THEN 'provisioned' ELSE 'start_not_reached' END AS status
    `);
    return result.rows[0]?.status;
  }

  async reviewFailure(context: ExecutionContext, input: ReviewJoinerProvisioningFailureInput) {
    const changes = input.action === 'review'
      ? sql`recovery_owner_principal_id = coalesce(recovery_owner_principal_id, ${context.principal.id}),
          reviewed_at = coalesce(reviewed_at, ${context.now})`
      : sql`denied_at = ${context.now}, denial_reason = ${input.reason}`;
    const owner = input.action === 'review'
      ? sql`(recovery_owner_principal_id IS NULL OR (recovery_owner_principal_id = ${context.principal.id} AND reviewed_at <= ${context.now}))`
      : sql`recovery_owner_principal_id = ${context.principal.id} AND reviewed_at <= ${context.now}`;
    const result = await this.transaction.execute(sql`
      UPDATE access.joiner_access_requests SET ${changes}
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.requestId}::uuid
        AND last_failed_at <= ${context.now} AND provisioned_at IS NULL AND denied_at IS NULL AND ${owner}
      RETURNING id
    `);
    return result.rows.length > 0;
  }

  async findOwnRequest(context: ExecutionContext, id: string) {
    const result = await this.transaction.execute<Omit<JoinerAccessRequest, 'recoveryOwnerPrincipalId' | 'denialReason'> & { recoveryOwnerPrincipalId: string | null; denialReason: string | null }>(sql`
      SELECT id AS "requestId", entitlement,
        CASE WHEN reviewed_at <= ${context.now} THEN recovery_owner_principal_id END AS "recoveryOwnerPrincipalId",
        CASE WHEN denied_at <= ${context.now} THEN denial_reason END AS "denialReason",
        CASE WHEN provisioned_at <= ${context.now} THEN 'provisioned'
          WHEN denied_at <= ${context.now} THEN 'denied'
          WHEN last_failed_at <= ${context.now} THEN 'start_not_reached'
          WHEN approved_at <= ${context.now} THEN 'approved' ELSE 'pending_approval' END AS status
      FROM access.joiner_access_requests
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${id}::uuid
        AND requester_principal_id = ${context.principal.id} AND requested_at <= ${context.now}
    `);
    const row = result.rows[0];
    if (!row) return undefined;
    const { recoveryOwnerPrincipalId, denialReason, ...request } = row;
    return { ...request, ...(recoveryOwnerPrincipalId ? { recoveryOwnerPrincipalId } : {}), ...(denialReason ? { denialReason } : {}) };
  }

  async listOwnEntitlements(context: ExecutionContext) {
    return this.listEntitlements(context, context.principal.id);
  }

  private async listEntitlements(context: ExecutionContext, workerPrincipalId: string) {
    const result = await this.transaction.execute<{ entitlement: string }>(sql`
      SELECT DISTINCT entitlement FROM access.joiner_access_requests
      WHERE organization_id = ${context.organizationId}::uuid AND joiner_principal_id = ${workerPrincipalId}
        AND provisioned_at <= ${context.now}
        AND ${workerAccessIsActive(context.organizationId, workerPrincipalId, context.now)}
      ORDER BY entitlement
    `);
    return result.rows.map(row => row.entitlement);
  }

  async recordMoverChange(context: ExecutionContext, input: RecordApprovedMoverAccessChangeInput) {
    const result = await this.transaction.execute<{ id: string }>(sql`
      INSERT INTO access.approved_mover_access_changes
        (organization_id, worker_principal_id, approval_reference, authorized_entitlements, approved_by, approved_at)
      VALUES (${context.organizationId}::uuid, ${input.workerPrincipalId}, ${input.approvalReference},
        ARRAY(SELECT jsonb_array_elements_text(${JSON.stringify(input.authorizedEntitlements)}::jsonb)),
        ${context.principal.id}, ${context.now})
      ON CONFLICT (organization_id, worker_principal_id, approval_reference) DO NOTHING
      RETURNING id
    `);
    return result.rows[0]?.id;
  }

  async reconcileMoverChange(context: ExecutionContext, id: string) {
    const result = await this.transaction.execute<{
      workerPrincipalId: string; authorized: string[]; reconciliation: MoverAccessReconciliation | null;
    }>(sql`
      SELECT worker_principal_id AS "workerPrincipalId", authorized_entitlements AS authorized, reconciliation
      FROM access.approved_mover_access_changes
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${id}::uuid
        AND approved_at <= ${context.now} AND (reviewed_at IS NULL OR reviewed_at <= ${context.now})
      FOR UPDATE
    `);
    const approved = result.rows[0];
    if (!approved) return undefined;
    if (approved.reconciliation) return approved.reconciliation;
    const existing = await this.listEntitlements(context, approved.workerPrincipalId);
    const existingSet = new Set(existing);
    const authorized = new Set(approved.authorized);
    const review: MoverAccessReconciliation = {
      newlyAuthorized: approved.authorized.filter(entitlement => !existingSet.has(entitlement)),
      retained: existing.filter(entitlement => authorized.has(entitlement)),
      pendingRemoval: existing.filter(entitlement => !authorized.has(entitlement))
        .map(entitlement => ({ entitlement, responsiblePrincipalId: context.principal.id })),
    };
    await this.transaction.execute(sql`
      UPDATE access.approved_mover_access_changes SET reconciliation = ${JSON.stringify(review)}::jsonb, reviewed_at = ${context.now}
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${id}::uuid
    `);
    return review;
  }
}
