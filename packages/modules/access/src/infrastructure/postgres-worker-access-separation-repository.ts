import { sql, type SQL } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  ProcessWorkerAccessSeparationInput, RecordWorkerAccessSeparationInput, WorkerAccessRemoval, WorkerAccessSeparationRepository,
} from '../application/worker-access-separation.ts';

export function workerAccessIsActive(organizationId: string, principal: string | SQL, now: Date) {
  return sql`NOT EXISTS (SELECT 1 FROM access.worker_access_separations separation
    WHERE separation.organization_id = ${organizationId}::uuid AND separation.worker_principal_id = ${principal}
      AND separation.effective_at <= ${now} AND separation.recorded_at <= ${now})`;
}

export class PostgresWorkerAccessSeparationRepository implements WorkerAccessSeparationRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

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
