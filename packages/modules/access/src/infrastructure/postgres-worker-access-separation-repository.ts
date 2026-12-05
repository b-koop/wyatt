import { sql, type SQL } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  ProcessWorkerAccessSeparationInput, RecordWorkerAccessSeparationInput, SoftwareAccessSeparationReview, WorkerAccessRemoval, WorkerAccessRemovalInventory, WorkerAccessSeparationRepository,
} from '../application/worker-access-separation.ts';

export function workerAccessIsActive(organizationId: string, principal: string | SQL, now: Date) {
  return sql`NOT EXISTS (SELECT 1 FROM access.worker_access_separations separation
    WHERE separation.organization_id = ${organizationId}::uuid AND separation.worker_principal_id = ${principal}
      AND separation.effective_at <= ${now} AND separation.recorded_at <= ${now})`;
}

const releasedEntitlements = sql`ARRAY(
  SELECT DISTINCT request.entitlement
  FROM access.joiner_access_requests request
  WHERE request.organization_id = separation.organization_id AND request.joiner_principal_id = separation.worker_principal_id
    AND request.provisioned_at <= greatest(separation.effective_at, separation.recorded_at)
    AND NOT EXISTS (SELECT 1 FROM access.current_role_access_revocations revocation
      WHERE revocation.organization_id = request.organization_id AND revocation.request_id = request.id
        AND revocation.revoked_at <= greatest(separation.effective_at, separation.recorded_at))
  ORDER BY request.entitlement
)`;

export class PostgresWorkerAccessSeparationRepository implements WorkerAccessSeparationRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async reviewSoftwareAccess(context: ExecutionContext, workerPrincipalId: string) {
    await this.transaction.execute(sql`
      INSERT INTO access.software_access_separation_reviews
        (organization_id, worker_principal_id, released_entitlements, reviewed_at, reviewed_by)
      SELECT separation.organization_id, separation.worker_principal_id,
        ${releasedEntitlements},
        ${context.now}, ${context.principal.id}
      FROM access.worker_access_separations separation
      WHERE separation.organization_id = ${context.organizationId}::uuid AND separation.worker_principal_id = ${workerPrincipalId}
        AND separation.effective_at <= ${context.now} AND separation.recorded_at <= ${context.now}
      ON CONFLICT (organization_id, worker_principal_id) DO NOTHING
    `);
  }

  async findSoftwareAccessReview(context: ExecutionContext, workerPrincipalId: string): Promise<SoftwareAccessSeparationReview | undefined> {
    const result = await this.transaction.execute<{ entitlements: string[]; reviewedAt: Date | string; effectiveAt: Date | string }>(sql`
      SELECT review.released_entitlements AS entitlements, review.reviewed_at AS "reviewedAt",
        greatest(separation.effective_at, separation.recorded_at) AS "effectiveAt"
      FROM access.software_access_separation_reviews review
      JOIN access.worker_access_separations separation
        ON separation.organization_id = review.organization_id AND separation.worker_principal_id = review.worker_principal_id
      WHERE review.organization_id = ${context.organizationId}::uuid AND review.worker_principal_id = ${workerPrincipalId}
        AND review.reviewed_at <= ${context.now}
    `);
    const row = result.rows[0];
    return row && {
      workerPrincipalId,
      reviewedAt: new Date(row.reviewedAt),
      assignments: row.entitlements.map(entitlement => ({ entitlement, status: 'released', effectiveAt: new Date(row.effectiveAt) })),
    };
  }

  async recordSeparation(context: ExecutionContext, input: RecordWorkerAccessSeparationInput) {
    const result = await this.transaction.execute(sql`
      INSERT INTO access.worker_access_separations (organization_id, worker_principal_id, effective_at, recorded_at, recorded_by)
      VALUES (${context.organizationId}::uuid, ${input.workerPrincipalId}, ${input.effectiveAt}, ${context.now}, ${context.principal.id})
      ON CONFLICT (organization_id, worker_principal_id) DO NOTHING
      RETURNING worker_principal_id
    `);
    return result.rows.length > 0;
  }

  async processSeparation(context: ExecutionContext, input: ProcessWorkerAccessSeparationInput) {
    const changes = input.credentials === 'delayed'
      ? sql`credential_delay_reason = coalesce(credential_delay_reason, ${input.reason})`
      : sql`credential_removed_at = ${context.now}, credential_confirmation_reference = ${input.confirmationReference}`;
    const result = await this.transaction.execute(sql`
      UPDATE access.worker_access_separations
      SET processed_at = coalesce(processed_at, ${context.now}),
        recovery_owner_principal_id = coalesce(recovery_owner_principal_id, ${context.principal.id}), ${changes}
      WHERE organization_id = ${context.organizationId}::uuid AND worker_principal_id = ${input.workerPrincipalId}
        AND effective_at <= ${context.now} AND recorded_at <= ${context.now} AND credential_removed_at IS NULL
        AND (processed_at IS NULL OR (processed_at <= ${context.now} AND recovery_owner_principal_id = ${context.principal.id}))
      RETURNING worker_principal_id
    `);
    return result.rows.length > 0;
  }

  async findRemovalInventory(context: ExecutionContext, workerPrincipalId: string): Promise<WorkerAccessRemovalInventory | undefined> {
    const removal = await this.findRemoval(context, workerPrincipalId);
    if (!removal) return undefined;
    const result = await this.transaction.execute<{ entitlements: string[]; effectiveAt: Date | string }>(sql`
      SELECT coalesce(review.released_entitlements, ${releasedEntitlements}) AS entitlements,
        greatest(separation.effective_at, separation.recorded_at) AS "effectiveAt"
      FROM access.worker_access_separations separation
      LEFT JOIN access.software_access_separation_reviews review
        ON review.organization_id = separation.organization_id AND review.worker_principal_id = separation.worker_principal_id
        AND review.reviewed_at <= ${context.now}
      WHERE separation.organization_id = ${context.organizationId}::uuid AND separation.worker_principal_id = ${workerPrincipalId}
        AND separation.processed_at <= ${context.now}
    `);
    const row = result.rows[0];
    if (!row) return undefined;
    const effectiveAt = new Date(row.effectiveAt);
    return { ...removal, assignments: row.entitlements.map(entitlement => ({ entitlement, status: 'released', effectiveAt })) };
  }

  async findRemoval(context: ExecutionContext, workerPrincipalId: string): Promise<WorkerAccessRemoval | undefined> {
    const result = await this.transaction.execute<{ owner: string; reason: string | null; confirmation: string | null }>(sql`
      SELECT recovery_owner_principal_id AS owner, credential_delay_reason AS reason,
        CASE WHEN credential_removed_at <= ${context.now} THEN credential_confirmation_reference END AS confirmation
      FROM access.worker_access_separations
      WHERE organization_id = ${context.organizationId}::uuid AND worker_principal_id = ${workerPrincipalId}
        AND processed_at <= ${context.now}
    `);
    const row = result.rows[0];
    if (!row) return undefined;
    const credentialRemoval = row.confirmation ? { status: 'removed' as const, confirmationReference: row.confirmation }
      : row.reason ? { status: 'delayed' as const, reason: row.reason, responsiblePrincipalId: row.owner } : undefined;
    return credentialRemoval && { workerPrincipalId, accountStatus: 'disabled_in_access_service', credentialRemoval };
  }
}
