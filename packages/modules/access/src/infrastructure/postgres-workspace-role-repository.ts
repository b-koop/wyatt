import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext, PrincipalId } from '@wyatt/kernel';
import type { ChangeWorkspaceRoleInput, WorkspaceRoleAssignment } from '../contracts.ts';
import type { WorkspaceRoleRepository } from '../application/workspace-roles.ts';
import { workerAccessIsActive } from './postgres-worker-access-separation-repository.ts';

export class PostgresWorkspaceRoleRepository implements WorkspaceRoleRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async isActive(context: ExecutionContext, principalId: PrincipalId): Promise<boolean> {
    const result = await this.transaction.execute<{ active: boolean }>(sql`
      SELECT ${workerAccessIsActive(context.organizationId, principalId, context.now)} AS active
    `);
    return result.rows[0]?.active === true;
  }

  async record(context: ExecutionContext, input: ChangeWorkspaceRoleInput, action: 'grant' | 'revoke'): Promise<void> {
    const lockKey = JSON.stringify(['access.workspace_role_events', context.organizationId, input.targetPrincipalId, input.roleId]);
    await this.transaction.execute(sql`SELECT pg_advisory_xact_lock(hashtextextended(${lockKey}, 0))`);
    // The lock serializes changes to this assignment so repeated requests don't add duplicate events.
    await this.transaction.execute(sql`
      INSERT INTO access.workspace_role_events (
        organization_id, target_principal_id, role_id, action, actor_principal_id, recorded_at
      )
      SELECT ${context.organizationId}::uuid, ${input.targetPrincipalId}, ${input.roleId}, ${action},
        ${context.principal.id}, ${context.now}
      WHERE ${action} <> COALESCE((
        SELECT action
        FROM access.workspace_role_events
        WHERE organization_id = ${context.organizationId}::uuid
          AND target_principal_id = ${input.targetPrincipalId}
          AND role_id = ${input.roleId}
        ORDER BY event_id DESC
        LIMIT 1
      ), 'revoke')
    `);
  }

  async list(context: ExecutionContext, target?: PrincipalId): Promise<readonly WorkspaceRoleAssignment[]> {
    const result = await this.transaction.execute<{
      targetPrincipalId: PrincipalId;
      roleId: WorkspaceRoleAssignment['roleId'];
      grantedBy: PrincipalId;
      grantedAt: Date | string;
    }>(sql`
      SELECT target_principal_id AS "targetPrincipalId", role_id AS "roleId",
        actor_principal_id AS "grantedBy", recorded_at AS "grantedAt"
      FROM (
        SELECT DISTINCT ON (target_principal_id, role_id)
          target_principal_id, role_id, actor_principal_id, action, recorded_at
        FROM access.workspace_role_events
        WHERE organization_id = ${context.organizationId}::uuid
          ${target === undefined ? sql.empty() : sql`AND target_principal_id = ${target}`}
        ORDER BY target_principal_id, role_id, event_id DESC
      ) AS latest
      WHERE action = 'grant'
      ORDER BY target_principal_id, role_id
    `);
    return result.rows.map(({ grantedAt, ...assignment }) => ({
      ...assignment,
      grantedAt: grantedAt instanceof Date ? grantedAt : new Date(grantedAt),
    }));
  }
}
