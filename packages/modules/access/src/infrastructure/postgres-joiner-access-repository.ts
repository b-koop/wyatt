import { workerAccessIsActive } from './postgres-worker-access-separation-repository.ts';
import type { MoverAccessReconciliation, MoverAccessRepository, RecordApprovedMoverAccessChangeInput, RequestOwnMoverAccessInput } from '../application/mover-access.ts';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  AuthorizeJoinerStartInput, JoinerAccessRepository, JoinerAccessRequest, RequestJoinerAccessInput, ReviewJoinerProvisioningFailureInput,
} from '../application/joiner-access.ts';

const requestHasNoRevocation = sql`NOT EXISTS (
  SELECT 1 FROM access.current_role_access_revocations revocation
  WHERE revocation.organization_id = request.organization_id AND revocation.request_id = request.id
)`;

export class PostgresJoinerAccessRepository implements JoinerAccessRepository, MoverAccessRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async authorizeStart(context: ExecutionContext, input: AuthorizeJoinerStartInput) {
    const { assignedRole } = input;
    const accessPurposes = assignedRole && Object.fromEntries(assignedRole.access.map(item => [item.entitlement, item.workPurpose]));
    const result = await this.transaction.execute(sql`
      INSERT INTO access.authorized_joiner_starts (organization_id, joiner_principal_id, starts_at, authorized_by, authorized_at, assigned_role, role_access_purposes)
      VALUES (${context.organizationId}::uuid, ${input.joinerPrincipalId}, ${input.startsAt}, ${context.principal.id}, ${context.now},
        ${assignedRole?.name ?? null}, ${accessPurposes ? JSON.stringify(accessPurposes) : null}::jsonb)
      ON CONFLICT (organization_id, joiner_principal_id) DO NOTHING
      RETURNING joiner_principal_id
    `);
    return result.rows.length > 0;
  }

  async request(context: ExecutionContext, input: RequestJoinerAccessInput, requireAssignedRole = false) {
    const result = await this.transaction.execute<{ id: string }>(sql`
      INSERT INTO access.joiner_access_requests
        (organization_id, joiner_principal_id, requester_principal_id, entitlement, requested_at)
      SELECT organization_id, joiner_principal_id, ${context.principal.id}, ${input.entitlement}, ${context.now}
      FROM access.authorized_joiner_starts
      WHERE organization_id = ${context.organizationId}::uuid AND joiner_principal_id = ${input.joinerPrincipalId}
        AND authorized_at <= ${context.now}
        AND ((role_access_purposes IS NULL AND NOT ${requireAssignedRole}) OR role_access_purposes ? ${input.entitlement})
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
        AND ${requestHasNoRevocation}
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
    const result = await this.transaction.execute<Omit<JoinerAccessRequest, 'recoveryOwnerPrincipalId' | 'denialReason' | 'workPurpose'> & { recoveryOwnerPrincipalId: string | null; denialReason: string | null; workPurpose: string | null }>(sql`
      SELECT request.id AS "requestId", request.entitlement,
        start.role_access_purposes ->> request.entitlement AS "workPurpose",
        CASE WHEN reviewed_at <= ${context.now} THEN recovery_owner_principal_id END AS "recoveryOwnerPrincipalId",
        CASE WHEN denied_at <= ${context.now} THEN denial_reason END AS "denialReason",
        CASE WHEN EXISTS (SELECT 1 FROM access.current_role_access_revocations revocation
          WHERE revocation.organization_id = request.organization_id AND revocation.request_id = request.id
            AND revocation.revoked_at <= ${context.now}) THEN 'revoked'
          WHEN provisioned_at <= ${context.now} THEN 'provisioned'
          WHEN denied_at <= ${context.now} THEN 'denied'
          WHEN last_failed_at <= ${context.now} THEN 'start_not_reached'
          WHEN approved_at <= ${context.now} THEN 'approved' ELSE 'pending_approval' END AS status
      FROM access.joiner_access_requests request
      JOIN access.authorized_joiner_starts start USING (organization_id, joiner_principal_id)
      WHERE request.organization_id = ${context.organizationId}::uuid AND request.id = ${id}::uuid
        AND requester_principal_id = ${context.principal.id} AND requested_at <= ${context.now}
    `);
    const row = result.rows[0];
    if (!row) return undefined;
    const { recoveryOwnerPrincipalId, denialReason, workPurpose, ...request } = row;
    return { ...request, ...(recoveryOwnerPrincipalId ? { recoveryOwnerPrincipalId } : {}), ...(denialReason ? { denialReason } : {}),
      ...(workPurpose ? { workPurpose } : {}) };
  }

  async listOwnEntitlements(context: ExecutionContext) {
    return this.listEntitlements(context, context.principal.id);
  }

  async listEntitlements(context: ExecutionContext, workerPrincipalId: string) {
    const result = await this.transaction.execute<{ entitlement: string }>(sql`
      SELECT DISTINCT entitlement FROM access.joiner_access_requests request
      WHERE organization_id = ${context.organizationId}::uuid AND joiner_principal_id = ${workerPrincipalId}
        AND provisioned_at <= ${context.now}
        AND NOT EXISTS (SELECT 1 FROM access.current_role_access_revocations revocation
          WHERE revocation.organization_id = request.organization_id AND revocation.request_id = request.id
            AND revocation.revoked_at <= ${context.now})
        AND ${workerAccessIsActive(context.organizationId, workerPrincipalId, context.now)}
      ORDER BY entitlement
    `);
    return result.rows.map(row => row.entitlement);
  }

  async recordMoverChange(context: ExecutionContext, input: RecordApprovedMoverAccessChangeInput) {
    const result = await this.transaction.execute<{ id: string }>(sql`
      INSERT INTO access.approved_mover_access_changes
        (organization_id, worker_principal_id, approval_reference, authorized_entitlements, approved_by, approved_at, work_purpose)
      VALUES (${context.organizationId}::uuid, ${input.workerPrincipalId}, ${input.approvalReference},
        ARRAY(SELECT jsonb_array_elements_text(${JSON.stringify(input.authorizedEntitlements)}::jsonb)),
        ${context.principal.id}, ${context.now}, ${input.workPurpose ?? null})
      ON CONFLICT (organization_id, worker_principal_id, approval_reference) DO NOTHING
      RETURNING id
    `);
    return result.rows[0]?.id;
  }

  async requestOwnMoverAccess(context: ExecutionContext, input: RequestOwnMoverAccessInput) {
    const change = await this.transaction.execute(sql`
      SELECT id FROM access.approved_mover_access_changes
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.changeId}::uuid
        AND worker_principal_id = ${context.principal.id} AND approved_at <= ${context.now}
        AND work_purpose IS NOT NULL AND ${input.entitlement} = ANY(authorized_entitlements)
        AND reviewed_at IS NULL AND ${workerAccessIsActive(context.organizationId, context.principal.id, context.now)}
      FOR UPDATE
    `);
    if (!change.rows.length) return false;
    await this.transaction.execute(sql`
      INSERT INTO access.mover_access_requests (organization_id, change_id, entitlement, requested_at)
      VALUES (${context.organizationId}::uuid, ${input.changeId}::uuid, ${input.entitlement}, ${context.now})
      ON CONFLICT (organization_id, change_id, entitlement) DO NOTHING
    `);
    return true;
  }

  async reconcileMoverChange(context: ExecutionContext, id: string) {
    const result = await this.transaction.execute<{
      workerPrincipalId: string; authorized: string[]; workPurpose: string | null; reconciliation: MoverAccessReconciliation | null;
    }>(sql`
      SELECT worker_principal_id AS "workerPrincipalId", authorized_entitlements AS authorized, work_purpose AS "workPurpose", reconciliation
      FROM access.approved_mover_access_changes
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${id}::uuid
        AND approved_at <= ${context.now} AND (reviewed_at IS NULL OR reviewed_at <= ${context.now})
      FOR UPDATE
    `);
    const approved = result.rows[0];
    if (!approved) return undefined;
    if (approved.reconciliation) return approved.reconciliation;
    let requestedAccess: MoverAccessReconciliation['requestedAccess'];
    if (approved.workPurpose) {
      const requests = await this.transaction.execute<{ entitlement: string; requestedAt: Date | string }>(sql`
        SELECT entitlement, requested_at AS "requestedAt" FROM access.mover_access_requests
        WHERE organization_id = ${context.organizationId}::uuid AND change_id = ${id}::uuid
        ORDER BY entitlement
      `);
      if (!requests.rows.length || requests.rows.some(request => new Date(request.requestedAt) > context.now)) return undefined;
      requestedAccess = { workPurpose: approved.workPurpose, entitlements: requests.rows.map(request => request.entitlement) };
    }
    const existing = await this.listEntitlements(context, approved.workerPrincipalId);
    const existingSet = new Set(existing);
    const authorized = new Set(approved.authorized);
    const review: MoverAccessReconciliation = {
      ...(requestedAccess ? { requestedAccess } : {}),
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

  async recordCurrentRoleDecision(context: ExecutionContext, id: string) {
    const result = await this.transaction.execute<{
      workerPrincipalId: string; reviewedAt: Date | string; reconciliation: MoverAccessReconciliation;
      remediationRecordedAt: Date | string | null;
    }>(sql`
      SELECT worker_principal_id AS "workerPrincipalId", reviewed_at AS "reviewedAt",
        reconciliation, remediation_recorded_at AS "remediationRecordedAt"
      FROM access.approved_mover_access_changes
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${id}::uuid
        AND reviewed_at <= ${context.now} AND (remediation_recorded_at IS NULL OR remediation_recorded_at <= ${context.now})
      FOR UPDATE
    `);
    const change = result.rows[0];
    if (!change) return undefined;
    if (!change.remediationRecordedAt) {
      const newer = await this.transaction.execute(sql`
        SELECT newer.id FROM access.approved_mover_access_changes newer
        JOIN access.approved_mover_access_changes reviewed
          ON newer.organization_id = reviewed.organization_id AND newer.worker_principal_id = reviewed.worker_principal_id
        WHERE reviewed.organization_id = ${context.organizationId}::uuid AND reviewed.id = ${id}::uuid
          AND newer.id <> reviewed.id AND newer.approved_at >= reviewed.approved_at
      `);
      if (newer.rows.length) return undefined;
      const obsolete = change.reconciliation.pendingRemoval.map(item => item.entitlement);
      await this.transaction.execute(sql`
        INSERT INTO access.current_role_access_revocations
          (organization_id, request_id, change_id, revoked_by, revoked_at)
        SELECT request.organization_id, request.id, ${id}::uuid, ${context.principal.id}, ${context.now}
        FROM access.joiner_access_requests request
        WHERE request.organization_id = ${context.organizationId}::uuid AND request.joiner_principal_id = ${change.workerPrincipalId}
          AND request.provisioned_at <= ${new Date(change.reviewedAt)}
          AND request.entitlement IN (SELECT jsonb_array_elements_text(${JSON.stringify(obsolete)}::jsonb))
        ON CONFLICT (organization_id, request_id) DO NOTHING
      `);
      await this.transaction.execute(sql`
        UPDATE access.approved_mover_access_changes SET remediation_recorded_at = ${context.now}
        WHERE organization_id = ${context.organizationId}::uuid AND id = ${id}::uuid
      `);
    }
    const revoked = await this.transaction.execute<{ entitlement: string }>(sql`
      SELECT DISTINCT request.entitlement
      FROM access.current_role_access_revocations revocation
      JOIN access.joiner_access_requests request ON request.organization_id = revocation.organization_id AND request.id = revocation.request_id
      WHERE revocation.organization_id = ${context.organizationId}::uuid AND revocation.change_id = ${id}::uuid
      ORDER BY request.entitlement
    `);
    return { removed: revoked.rows.map(row => row.entitlement) };
  }
}
