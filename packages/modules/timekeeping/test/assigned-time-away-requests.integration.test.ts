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
if (!ownerUrl || !appUrl) throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for assigned time-away integration tests');

test('assigned time-away queue requires both permission and assignment, isolates workspace, blocks self approval, and decides once', async () => {
  await migrateModule(ownerUrl, 'organization', organizationMigrations);
  await migrateModule(ownerUrl, 'timekeeping', timekeepingMigrations);
  const owner = createDatabase(ownerUrl);
  const app = createDatabase(appUrl);
  const orgA = randomUUID() as ExecutionContext['organizationId'];
  const orgB = randomUUID() as ExecutionContext['organizationId'];
  const ops = createTimekeepingModule().operations;
  const ctx = (organizationId: ExecutionContext['organizationId'], id: string, permissions: string[]): ExecutionContext => ({
    organizationId, principal: { id: id as ExecutionContext['principal']['id'], kind: 'user', permissions }, now: new Date('2027-04-01T12:00:00Z'),
  });
  const employee = ctx(orgA, 'employee-a', ['timekeeping.time_away.submit.own', 'timekeeping.time_away.read.own']);
  const employeeOtherWorkspace = ctx(orgB, 'employee-c', ['timekeeping.time_away.submit.own']);
  const selfApprover = ctx(orgA, 'employee-b', ['timekeeping.time_away.assigned.decide']);
  const manager = ctx(orgA, 'manager-a', ['timekeeping.time_away.assigned.decide']);
  const unrelatedManager = ctx(orgA, 'manager-b', ['timekeeping.time_away.assigned.decide']);
  const broadOnly = ctx(orgA, 'broad-only', ['timekeeping.time_away.decide']);
  const admin = ctx(orgA, 'workspace-admin', ['timekeeping.time_away.assignment.create']);
  const otherWorkspaceManager = ctx(orgB, 'manager-a', ['timekeeping.time_away.assigned.decide']);
  const workspaces = [orgA, orgB];
  try {
    for (const org of workspaces) {
      await withOrganization(owner, { organizationId: org }, async (_tx, client) => {
        await client.query(`INSERT INTO organization.workspaces (organization_id, name, primary_operating_jurisdiction, created_by_principal_id) VALUES ($1, 'Assigned time-away test', 'United States', 'creator')`, [org]);
      });
      const admin = ctx(org, 'creator', ['timekeeping.time_away.policy.register']);
      assert.deepEqual(await withOrganization(app, admin, tx => ops.registerTimeAwayPolicy(admin, { policyReference: 'leave' }, { transaction: tx })), { ok: true, value: true });
    }
    const requestA = await withOrganization(app, employee, tx => ops.submitTimeAwayRequest(employee, { requestReference: 'leave-a', policyReference: 'leave', startDate: '2027-04-12', endDate: '2027-04-13' }, { transaction: tx }));
    assert.equal(requestA.ok, true);
    const employeeB = ctx(orgA, 'employee-b', ['timekeeping.time_away.submit.own']);
    const requestB = await withOrganization(app, employeeB, tx => ops.submitTimeAwayRequest(employeeB, { requestReference: 'leave-b', policyReference: 'leave', startDate: '2027-04-14', endDate: '2027-04-15' }, { transaction: tx }));
  const requestOtherOrg = await withOrganization(app, employeeOtherWorkspace, tx => ops.submitTimeAwayRequest(employeeOtherWorkspace, { requestReference: 'leave-other', policyReference: 'leave', startDate: '2027-04-16', endDate: '2027-04-17' }, { transaction: tx }));
    assert.ok(requestA.ok && requestB.ok && requestOtherOrg.ok);
    if (!requestA.ok || !requestB.ok || !requestOtherOrg.ok) return;
    assert.deepEqual(await withOrganization(app, admin, tx => ops.assignTimeAwayRequestDecision(admin, { requestId: requestA.value, approverPrincipalId: 'manager-a' }, { transaction: tx })), { ok: true, value: true });
    assert.deepEqual(await withOrganization(app, admin, tx => ops.assignTimeAwayRequestDecision(admin, { requestId: requestB.value, approverPrincipalId: 'employee-b' }, { transaction: tx })), { ok: false, error: { code: 'conflict' } });
    assert.deepEqual(await withOrganization(app, admin, tx => ops.assignTimeAwayRequestDecision(admin, { requestId: requestB.value, approverPrincipalId: 'manager-b' }, { transaction: tx })), { ok: true, value: true });
    assert.deepEqual(await withOrganization(app, admin, tx => ops.assignTimeAwayRequestDecision(admin, { requestId: requestB.value, approverPrincipalId: 'manager-b' }, { transaction: tx })), { ok: false, error: { code: 'conflict' } });
    assert.deepEqual(await withOrganization(app, manager, tx => ops.assignTimeAwayRequestDecision(manager, { requestId: requestB.value, approverPrincipalId: 'manager-b' }, { transaction: tx })), { ok: false, error: { code: 'forbidden' } });
    const queue = await withOrganization(app, manager, tx => ops.listAssignedPendingTimeAwayRequests(manager, {}, { transaction: tx }));
    assert.equal(queue.ok, true);
    if (!queue.ok) return;
    assert.deepEqual(queue.value.map(r => r.id), [requestA.value]);
    assert.deepEqual(await withOrganization(app, unrelatedManager, tx => ops.listAssignedPendingTimeAwayRequests(unrelatedManager, {}, { transaction: tx })), { ok: true, value: [
      { id: requestB.value, employeePrincipalId: employeeB.principal.id, requestReference: 'leave-b', policyReference: 'leave', startDate: '2027-04-14', endDate: '2027-04-15', status: 'pending', submittedAt: new Date('2027-04-01T12:00:00.000Z') },
    ] });
    assert.deepEqual(await withOrganization(app, broadOnly, tx => ops.listAssignedPendingTimeAwayRequests(broadOnly, {}, { transaction: tx })), { ok: false, error: { code: 'forbidden' } });
    assert.deepEqual(await withOrganization(app, otherWorkspaceManager, tx => ops.listAssignedPendingTimeAwayRequests(otherWorkspaceManager, {}, { transaction: tx })), { ok: true, value: [] });
    assert.deepEqual(await withOrganization(app, employee, tx => ops.decideAssignedTimeAwayRequest(employee, { requestId: requestB.value, decision: 'approved' }, { transaction: tx })), { ok: false, error: { code: 'forbidden' } });
    assert.deepEqual(await withOrganization(app, selfApprover, tx => ops.decideAssignedTimeAwayRequest(selfApprover, { requestId: requestB.value, decision: 'approved' }, { transaction: tx })), { ok: false, error: { code: 'conflict' } });
    assert.deepEqual(await withOrganization(app, manager, tx => ops.decideAssignedTimeAwayRequest(manager, { requestId: requestB.value, decision: 'approved' }, { transaction: tx })), { ok: false, error: { code: 'conflict' } });
    const concurrentDecisions = await Promise.all([1, 2].map(() => withOrganization(app, manager, tx =>
      ops.decideAssignedTimeAwayRequest(manager, { requestId: requestA.value, decision: 'approved' }, { transaction: tx }))));
    assert.equal(concurrentDecisions.filter(result => result.ok).length, 1);
    assert.equal(concurrentDecisions.filter(result => !result.ok && result.error.code === 'conflict').length, 1);
    assert.deepEqual(await withOrganization(app, manager, tx => ops.decideAssignedTimeAwayRequest(manager, { requestId: requestA.value, decision: 'approved' }, { transaction: tx })), { ok: false, error: { code: 'conflict' } });
    assert.deepEqual(await withOrganization(app, manager, tx => ops.listAssignedPendingTimeAwayRequests(manager, {}, { transaction: tx })), { ok: true, value: [] });
    const decision = await withOrganization(owner, { organizationId: orgA }, (_tx, client) => client.query<{ decided_by: string }>('SELECT decided_by FROM timekeeping.time_away_decisions WHERE organization_id=$1 AND request_id=$2', [orgA, requestA.value]));
    assert.equal(decision.rows[0]?.decided_by, 'manager-a');
  } finally {
    for (const org of workspaces) await withOrganization(owner, { organizationId: org }, async (_tx, client) => {
      await client.query('DELETE FROM organization.workspaces WHERE organization_id=$1', [org]);
    });
    await Promise.all([owner.close(), app.close()]);
  }
});
