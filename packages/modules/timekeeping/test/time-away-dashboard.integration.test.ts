import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { createDatabase, withOrganization } from '@wyatt/db';
import { migrateModule } from '@wyatt/db/migrate';
import type { ExecutionContext } from '@wyatt/kernel';
import { organizationMigrations } from '@wyatt/organization/migrations';
import { createTimekeepingModule } from '../src/index.js';
import { timekeepingMigrations } from '../src/migrations.js';

const ownerUrl = process.env.DATABASE_OWNER_URL;
const appUrl = process.env.DATABASE_APP_URL;
if (!ownerUrl || !appUrl) throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for time-away integration tests');

test('employee dashboard queries scope requests to the employee and policy references to the workspace', async () => {
  await migrateModule(ownerUrl, 'organization', organizationMigrations);
  await migrateModule(ownerUrl, 'timekeeping', timekeepingMigrations);
  const owner = createDatabase(ownerUrl);
  const app = createDatabase(appUrl);
  const organizationA = randomUUID() as ExecutionContext['organizationId'];
  const organizationB = randomUUID() as ExecutionContext['organizationId'];
  const operations = createTimekeepingModule().operations;
  const context = (
    organizationId: ExecutionContext['organizationId'],
    employeeId: string,
    permissions: ExecutionContext['principal']['permissions'],
  ): ExecutionContext => ({
    organizationId,
    principal: { id: employeeId as ExecutionContext['principal']['id'], kind: 'user', permissions },
    now: new Date('2027-04-01T12:00:00Z'),
  });
  const employeePermissions = ['timekeeping.time_away.read.own', 'timekeeping.time_away.submit.own'];
  const employee = context(organizationA, 'employee-a', employeePermissions);
  const colleague = context(organizationA, 'employee-b', employeePermissions);
  const otherWorkspaceEmployee = context(organizationB, 'employee-a', employeePermissions);

  try {
    const role = await app.pool.query<{ current_user: string; rolsuper: boolean; rolbypassrls: boolean }>(
      'SELECT current_user, rolsuper, rolbypassrls FROM pg_roles WHERE rolname = current_user',
    );
    assert.deepEqual(role.rows[0], { current_user: 'wyatt_app', rolsuper: false, rolbypassrls: false });

    for (const [organizationId, policyReference] of [[organizationA, 'standard-leave'], [organizationB, 'separate-policy']] as const) {
      await withOrganization(owner, { organizationId }, async (_transaction, client) => {
        await client.query(
          `INSERT INTO organization.workspaces (organization_id, name, primary_operating_jurisdiction, created_by_principal_id)
           VALUES ($1, 'Time-away dashboard workspace', 'United States', 'creator')`,
          [organizationId],
        );
      });
      const administrator = context(organizationId, 'creator', ['timekeeping.time_away.policy.register']);
      const result = await withOrganization(app, administrator, (transaction) =>
        operations.registerTimeAwayPolicy(administrator, { policyReference }, { transaction }));
      assert.deepEqual(result, { ok: true, value: true });
    }

    for (const [requester, requestReference, policyReference] of [
      [employee, 'my-request', 'standard-leave'],
      [colleague, 'colleague-request', 'standard-leave'],
      [otherWorkspaceEmployee, 'separate-workspace-request', 'separate-policy'],
    ] as const) {
      const result = await withOrganization(app, requester, (transaction) =>
        operations.submitTimeAwayRequest(requester, {
          requestReference, policyReference, startDate: '2027-04-12', endDate: '2027-04-13',
        }, { transaction }));
      assert.equal(result.ok, true);
    }

    const requests = await withOrganization(app, employee, (transaction) =>
      operations.listOwnTimeAwayRequests(employee, {}, { transaction }));
    assert.equal(requests.ok, true);
    if (!requests.ok) assert.fail('Expected the employee to read their own requests');
    assert.deepEqual(requests.value.map(({ requestReference, status, startDate, endDate }) =>
      ({ requestReference, status, startDate, endDate })), [
      { requestReference: 'my-request', status: 'pending', startDate: '2027-04-12', endDate: '2027-04-13' },
    ]);

    const policies = await withOrganization(app, employee, (transaction) =>
      operations.listTimeAwayPolicyReferences(employee, {}, { transaction }));
    assert.deepEqual(policies, { ok: true, value: ['standard-leave'] });

    const unpermitted = context(organizationA, 'employee-a', []);
    const denied = await withOrganization(app, unpermitted, async (transaction) => [
      await operations.listOwnTimeAwayRequests(unpermitted, {}, { transaction }),
      await operations.listTimeAwayPolicyReferences(unpermitted, {}, { transaction }),
    ]);
    assert.deepEqual(denied, [
      { ok: false, error: { code: 'forbidden' } },
      { ok: false, error: { code: 'forbidden' } },
    ]);
  } finally {
    for (const organizationId of [organizationA, organizationB]) {
      await withOrganization(owner, { organizationId }, async (_transaction, client) => {
        await client.query('DELETE FROM organization.workspaces WHERE organization_id = $1', [organizationId]);
      });
    }
    await Promise.all([owner.close(), app.close()]);
  }
});
