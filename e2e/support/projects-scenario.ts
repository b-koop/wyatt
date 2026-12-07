import { randomUUID } from 'node:crypto';
import { createDatabase, processClaimedWork, withOrganization, type ClaimedWork, type Database } from '@wyatt/db';
import { migrate, migrateModule } from '@wyatt/db/migrate';
import type { ExecutionContext } from '@wyatt/kernel';
import { organizationMigrations } from '@wyatt/organization/migrations';
import { workflowMigrations } from '@wyatt/workflow/migrations';
import { projectsMigrations } from '@wyatt/projects/migrations';
import { procurementMigrations } from '@wyatt/procurement/migrations';
import { createWyattApplication } from '@wyatt/service';
import { handlers } from '../../apps/worker/src/handlers.js';

export class ProjectsScenario {
  private ownerDatabase?: Database;
  private database?: Database;
  private workspaceContext?: ExecutionContext;

  async prepareAccounts() {
    const ownerUrl = process.env.DATABASE_OWNER_URL;
    const appUrl = process.env.DATABASE_APP_URL;
    if (!ownerUrl || !appUrl) throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for project scenarios');
    await migrate(ownerUrl);
    await migrateModule(ownerUrl, 'organization', organizationMigrations);
    await migrateModule(ownerUrl, 'workflow', workflowMigrations);
    await migrateModule(ownerUrl, 'projects', projectsMigrations);
    await migrateModule(ownerUrl, 'procurement', procurementMigrations);
    this.ownerDatabase = createDatabase(ownerUrl);
    this.database = createDatabase(appUrl);
    const wyatt = createWyattApplication({ database: this.database, organizationBaseDomain: 'example.test' });
    const principal = (...permissions: string[]) => ({
      id: randomUUID() as ExecutionContext['principal']['id'], kind: 'user' as const, permissions,
    });
    const workspace = await wyatt.bootstrap.organization.createWorkspace(principal('organization.create'), {
      name: 'Projects Workspace', primaryOperatingJurisdiction: 'United States',
    });
    if (!workspace.ok) throw new Error('Expected a projects workspace');
    const context = (...permissions: string[]): ExecutionContext => ({
      organizationId: workspace.value.id, principal: principal(...permissions), now: new Date('2026-01-20T00:00:00Z'),
    });
    const lead = context('projects.plan.submit');
    this.workspaceContext = lead;
    return {
      projects: wyatt.modules.projects,
      procurement: wyatt.modules.procurement,
      workflow: wyatt.modules.workflow,
      lead,
      approver: context('projects.plan.review', 'workflow.approval.decide'),
      administrator: context('organization.approval-policy.manage'),
    };
  }

  async applyApprovalDecision(subjectId: string, now: Date) {
    const { ownerDatabase, database, workspaceContext } = this;
    if (!ownerDatabase || !database || !workspaceContext) throw new Error('Expected an active projects workspace');
    const event = await withOrganization(ownerDatabase, workspaceContext, async (_transaction, client) => {
      const result = await client.query<{ id: string; eventId: string; name: string; payload: unknown; attempts: number }>(
        `SELECT id, event_id AS "eventId", event_type AS name, payload, attempts FROM platform.outbox
         WHERE organization_id = $1 AND aggregate_id = $2 AND event_type = 'workflow.RequestDecided' AND completed_at IS NULL
         ORDER BY occurred_at, id LIMIT 1`,
        [workspaceContext.organizationId, subjectId],
      );
      return result.rows[0];
    });
    if (!event) throw new Error('Expected the project approval decision in the outbox');
    const work: ClaimedWork = { kind: 'outbox', organizationId: workspaceContext.organizationId, ...event };
    const worker: ExecutionContext = {
      ...workspaceContext, now,
      principal: { id: 'worker' as ExecutionContext['principal']['id'], kind: 'client', permissions: [] },
    };
    await processClaimedWork(database, work, (transaction, client) => handlers[work.name]!(work, worker, transaction, client));
  }

  async close() {
    try {
      if (this.ownerDatabase && this.workspaceContext) {
        const context = this.workspaceContext;
        await withOrganization(this.ownerDatabase, context, async (_transaction, client) => {
          for (const table of ['platform.inbox', 'platform.outbox', 'workflow.approval_policy_requests', 'workflow.approval_policies', 'workflow.approval_groups']) {
            await client.query(`DELETE FROM ${table} WHERE organization_id = $1`, [context.organizationId]);
          }
        });
        await this.ownerDatabase.pool.query('DELETE FROM organization.workspaces WHERE organization_id = $1', [context.organizationId]);
      }
    } finally {
      await Promise.all([this.ownerDatabase?.close(), this.database?.close()]);
    }
  }
}
