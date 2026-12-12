import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { createDatabase, withOrganization } from '@wyatt/db';
import { migrateModule } from '@wyatt/db/migrate';
import type { ExecutionContext, OrganizationId, PrincipalId } from '@wyatt/kernel';
import { organizationMigrations } from '@wyatt/organization/migrations';
import { createAccessModule } from '../src/index.js';
import { accessMigrations } from '../src/migrations.js';

const ownerUrl = process.env.DATABASE_OWNER_URL;
const appUrl = process.env.DATABASE_APP_URL;
if (!ownerUrl || !appUrl) throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for access integration tests');

test('role changes are audited and resolve only for the linked employee in their workspace', async () => {
  await migrateModule(ownerUrl, 'organization', organizationMigrations);
  await migrateModule(ownerUrl, 'access', accessMigrations);
  const owner = createDatabase(ownerUrl);
  const app = createDatabase(appUrl);
  const organizationA = randomUUID() as OrganizationId;
  const organizationB = randomUUID() as OrganizationId;
  const adminId = randomUUID() as PrincipalId;
  const employeeId = randomUUID() as PrincipalId;
  const outsiderId = randomUUID() as PrincipalId;
  const linkedEmployees = new Set([employeeId]);
  const roles = createAccessModule({
    workspaceRoles: {
      isInitialAdministrator: async (context) => context.organizationId === organizationA && context.principal.id === adminId,
      isLinkedEmployee: async (context, target) => context.organizationId === organizationA && linkedEmployees.has(target),
    },
  }).operations;

  function user(organizationId: OrganizationId, principalId: PrincipalId): ExecutionContext {
    return {
      organizationId,
      principal: { id: principalId, kind: 'user', permissions: [], verifiedContactEmail: 'employee@example.test' },
      now: new Date(),
    };
  }

  const admin = user(organizationA, adminId);
  const employee = user(organizationA, employeeId);
  const employeeRole = { targetPrincipalId: employeeId, roleId: 'employee' };
  const reviewerRole = { targetPrincipalId: employeeId, roleId: 'hr-reviewer' };
  const run = <K extends keyof Pick<typeof roles, 'grantWorkspaceRole' | 'revokeWorkspaceRole' | 'listWorkspaceRoleAssignments' | 'getOwnWorkspacePermissions'>>(
    name: K,
    context: ExecutionContext,
    input: unknown,
  ): ReturnType<(typeof roles)[K]> => withOrganization(app, context, async (transaction) =>
    roles[name](context, input, { transaction }),
  ) as ReturnType<(typeof roles)[K]>;

  try {
    for (const organizationId of [organizationA, organizationB]) {
      await withOrganization(owner, { organizationId }, async (_transaction, client) => {
        await client.query(
          `INSERT INTO organization.workspaces (organization_id, name, primary_operating_jurisdiction, created_by_principal_id)
           VALUES ($1, 'Role setup test', 'United States', $2)`,
          [organizationId, adminId],
        );
      });
    }

    assert.deepEqual(await run('grantWorkspaceRole', employee, employeeRole), { ok: false, error: { code: 'forbidden' } });
    assert.deepEqual(await run('grantWorkspaceRole', admin, { ...employeeRole, targetPrincipalId: adminId }), { ok: false, error: { code: 'forbidden' } });
    assert.deepEqual(await run('grantWorkspaceRole', admin, { ...employeeRole, targetPrincipalId: outsiderId }), { ok: false, error: { code: 'not_found' } });
    assert.deepEqual(await run('grantWorkspaceRole', admin, { ...employeeRole, roleId: 'workspace-admin' }), { ok: false, error: { code: 'invalid_input' } });
    assert.deepEqual(await run('getOwnWorkspacePermissions', employee, { targetPrincipalId: adminId }), { ok: false, error: { code: 'invalid_input' } });

    const grants = await Promise.all([run('grantWorkspaceRole', admin, employeeRole), run('grantWorkspaceRole', admin, employeeRole)]);
    assert.deepEqual(grants, [{ ok: true, value: true }, { ok: true, value: true }]);
    assert.deepEqual(await run('grantWorkspaceRole', admin, reviewerRole), { ok: true, value: true });
    assert.deepEqual(await run('getOwnWorkspacePermissions', employee, {}), {
      ok: true,
      value: ['timekeeping.time_away.read.own', 'timekeeping.time_away.submit.own', 'onboarding.employee.evidence.review'],
    });
    assert.deepEqual(await run('getOwnWorkspacePermissions', user(organizationB, employeeId), {}), { ok: true, value: [] });
    assert.deepEqual(await run('listWorkspaceRoleAssignments', employee, {}), { ok: false, error: { code: 'forbidden' } });

    const assignments = await run('listWorkspaceRoleAssignments', admin, {});
    assert.equal(assignments.ok, true);
    if (!assignments.ok) throw new Error('Expected administrator to list assigned roles');
    assert.deepEqual(assignments.value.map(({ roleId, targetPrincipalId, grantedBy }) => ({ roleId, targetPrincipalId, grantedBy })), [
      { roleId: 'employee', targetPrincipalId: employeeId, grantedBy: adminId },
      { roleId: 'hr-reviewer', targetPrincipalId: employeeId, grantedBy: adminId },
    ]);

    linkedEmployees.clear();
    assert.deepEqual(await run('getOwnWorkspacePermissions', employee, {}), { ok: true, value: [] });
    assert.deepEqual(await run('revokeWorkspaceRole', admin, reviewerRole), { ok: true, value: true });
    linkedEmployees.add(employeeId);
    assert.deepEqual(await run('getOwnWorkspacePermissions', employee, {}), {
      ok: true,
      value: ['timekeeping.time_away.read.own', 'timekeeping.time_away.submit.own'],
    });

    await withOrganization(app, admin, async (_transaction, client) => {
      const result = await client.query(
        'SELECT action, role_id, actor_principal_id FROM access.workspace_role_events ORDER BY event_id',
      );
      assert.deepEqual(result.rows, [
        { action: 'grant', role_id: 'employee', actor_principal_id: adminId },
        { action: 'grant', role_id: 'hr-reviewer', actor_principal_id: adminId },
        { action: 'revoke', role_id: 'hr-reviewer', actor_principal_id: adminId },
      ]);
    });
    await assert.rejects(() => withOrganization(app, admin, async (_transaction, client) => {
      await client.query('DELETE FROM access.workspace_role_events');
    }));
    const outsideScope = await withOrganization(app, { organizationId: organizationB }, async (_transaction, client) =>
      client.query('SELECT 1 FROM access.workspace_role_events'),
    );
    assert.equal(outsideScope.rowCount, 0);
  } finally {
    for (const organizationId of [organizationA, organizationB]) {
      await withOrganization(owner, { organizationId }, async (_transaction, client) => {
        await client.query('DELETE FROM organization.workspaces WHERE organization_id = $1', [organizationId]);
      });
    }
    await Promise.all([owner.close(), app.close()]);
  }
});
