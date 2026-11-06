import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { createDatabase, withOrganization } from '@wyatt/db';
import { migrateModule } from '@wyatt/db/migrate';
import type { ExecutionContext } from '@wyatt/kernel';
import { organizationMigrations } from '@wyatt/organization/migrations';
import { configureApprovalGroup, configureApprovalPolicy, MANAGE_APPROVAL_POLICY_PERMISSION, REQUEST_APPROVAL_PERMISSION, DECIDE_APPROVAL_PERMISSION } from '../src/index.js';
import { requestPolicyApproval, decidePolicyApprovalRequest, listApprovalRequestsForSubject } from '../src/application/approval-policy-request.js';
import { PostgresApprovalPolicyRepository } from '../src/infrastructure/postgres-approval-policy-repository.js';
import { PostgresPolicyApprovalRequestRepository } from '../src/infrastructure/postgres-policy-approval-request-repository.js';
import { workflowMigrations } from '../src/migrations.js';
import type { ApprovalRule } from '../src/contracts.ts';

const ownerUrl = process.env.DATABASE_OWNER_URL;
const appUrl = process.env.DATABASE_APP_URL;
if (!ownerUrl || !appUrl) throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for workflow policy integration tests');

test('nested approval policies snapshot membership, resolve one-of branches early, and preserve every rejection reason', async () => {
  await migrateModule(ownerUrl, 'organization', organizationMigrations);
  await migrateModule(ownerUrl, 'workflow', workflowMigrations);
  const owner = createDatabase(ownerUrl);
  const app = createDatabase(appUrl);
  const organizationId = randomUUID() as ExecutionContext['organizationId'];
  const otherOrganizationId = randomUUID() as ExecutionContext['organizationId'];
  const requesterId = randomUUID();
  const approverA = randomUUID();
  const approverB = randomUUID();
  const approverC = randomUUID();
  const approverD = randomUUID();
  const subjectId = randomUUID();
  const action = 'workforce.employee-profile-correction.approve';
  const now = new Date('2026-11-04T12:00:00Z');
  const context = (principalId: string, permissions: readonly string[], tenantId = organizationId): ExecutionContext => ({
    organizationId: tenantId, principal: { id: principalId as ExecutionContext['principal']['id'], kind: 'user', permissions }, now,
  });
  const administrator = context(randomUUID(), [MANAGE_APPROVAL_POLICY_PERMISSION]);
  const requester = context(requesterId, [REQUEST_APPROVAL_PERMISSION]);
  const configureGroup = async (name: string, members: string[]) => withOrganization(app, administrator, (transaction) =>
    configureApprovalGroup(administrator, { name, approverPrincipalIds: members }, new PostgresApprovalPolicyRepository(transaction)));
  const configurePolicy = async (expression: ApprovalRule) => withOrganization(app, administrator, (transaction) =>
    configureApprovalPolicy(administrator, { action, expression }, new PostgresApprovalPolicyRepository(transaction)));
  const createRequest = async () => withOrganization(app, requester, (transaction) =>
    requestPolicyApproval(requester, { action, subjectId }, new PostgresPolicyApprovalRequestRepository(transaction)));
  const decide = async (principalId: string, requestId: string, decision: 'approved' | 'rejected', reason: string) => {
    const approver = context(principalId, [DECIDE_APPROVAL_PERMISSION]);
    return withOrganization(app, approver, (transaction) => decidePolicyApprovalRequest(
      approver, { requestId, decision, reason }, new PostgresPolicyApprovalRequestRepository(transaction), async () => undefined,
    ));
  };

  try {
    const role = await app.pool.query<{ current_user: string; rolsuper: boolean; rolbypassrls: boolean }>(
      'SELECT current_user, (SELECT rolsuper FROM pg_roles WHERE rolname=current_user) AS rolsuper, (SELECT rolbypassrls FROM pg_roles WHERE rolname=current_user) AS rolbypassrls',
    );
    assert.deepEqual(role.rows[0], { current_user: 'wyatt_app', rolsuper: false, rolbypassrls: false });
    for (const tenantId of [organizationId, otherOrganizationId]) {
      await withOrganization(owner, { organizationId: tenantId }, async (_transaction, client) => {
        await client.query(
          `INSERT INTO organization.workspaces (organization_id, name, primary_operating_jurisdiction, created_by_principal_id) VALUES ($1, 'Workflow policy integration', 'United States', $2)`,
          [tenantId, randomUUID()],
        );
      });
    }

    const firstGroup = await configureGroup('Nested review group', [approverA, approverB]);
    const secondGroup = await configureGroup('Additional review group', [approverC]);
    const finalGroup = await configureGroup('Final review group', [approverD]);
    assert.equal(firstGroup.ok, true);
    assert.equal(secondGroup.ok, true);
    assert.equal(finalGroup.ok, true);
    if (!firstGroup.ok || !secondGroup.ok || !finalGroup.ok) return;
    assert.equal((await configurePolicy({ allOf: [
      { oneOf: [{ groupId: firstGroup.value.id, mode: 'oneOf' }] },
      { allOf: [{ oneOf: [{ groupId: secondGroup.value.id, mode: 'oneOf' }, { groupId: finalGroup.value.id, mode: 'oneOf' }] }] },
    ] })).ok, true);

    const request = await createRequest();
    assert.equal(request.ok, true);
    if (!request.ok) return;
    const otherTenantRequester = context(requesterId, [REQUEST_APPROVAL_PERMISSION], otherOrganizationId);
    const crossTenantRequests = await withOrganization(app, otherTenantRequester, (transaction) => listApprovalRequestsForSubject(
      otherTenantRequester, { action, subjectId }, new PostgresPolicyApprovalRequestRepository(transaction),
    ));
    assert.deepEqual(crossTenantRequests, { ok: true, value: [] });
    const requestId = request.value[0]?.requestId;
    assert.ok(requestId);
    assert.deepEqual(new Set(request.value.map((item) => item.approverPrincipalId)), new Set([approverA, approverB, approverC, approverD]));

    // Membership is captured for this request, even if the reusable group later changes.
    await withOrganization(owner, { organizationId }, async (_transaction, client) => {
      await client.query('UPDATE workflow.approval_groups SET approver_principal_ids = $3::uuid[] WHERE organization_id = $1 AND id = $2', [organizationId, firstGroup.value.id, [randomUUID()]]);
    });
    const approved = await decide(approverA, requestId, 'approved', 'Evidence is sufficient.');
    assert.equal(approved.ok, true);
    const noLongerActionable = await decide(approverB, requestId, 'rejected', 'Late response.');
    assert.deepEqual(noLongerActionable, { ok: false, error: { code: 'conflict' } });
    const reviewer = context(approverA, [DECIDE_APPROVAL_PERMISSION]);
    const afterEarlyApproval = await withOrganization(app, reviewer, (transaction) => listApprovalRequestsForSubject(
      reviewer, { action, subjectId }, new PostgresPolicyApprovalRequestRepository(transaction),
    ));
    assert.equal(afterEarlyApproval.ok, true);
    if (afterEarlyApproval.ok) {
      assert.equal(afterEarlyApproval.value.find((item) => item.approverPrincipalId === approverB)?.actionable, false);
      assert.equal(afterEarlyApproval.value.find((item) => item.approverPrincipalId === approverA)?.decision, 'approved');
    }

    await withOrganization(owner, { organizationId }, async (_transaction, client) => {
      await client.query('UPDATE workflow.approval_groups SET approver_principal_ids = $3::uuid[] WHERE organization_id = $1 AND id = $2', [organizationId, firstGroup.value.id, [approverA, approverB]]);
    });

    const rejectionSubject = randomUUID();
    const rejectionRequester = context(requesterId, [REQUEST_APPROVAL_PERMISSION]);
    const rejectedRequest = await withOrganization(app, rejectionRequester, (transaction) => requestPolicyApproval(
      rejectionRequester, { action, subjectId: rejectionSubject }, new PostgresPolicyApprovalRequestRepository(transaction),
    ));
    assert.equal(rejectedRequest.ok, true);
    if (!rejectedRequest.ok) return;
    const rejectedId = rejectedRequest.value[0]?.requestId;
    assert.ok(rejectedId);
    const firstRejection = await decide(approverA, rejectedId, 'rejected', 'The record is incomplete.');
    assert.equal(firstRejection.ok, true);
    const finalRejection = await decide(approverB, rejectedId, 'rejected', 'The role is not supported.');
    assert.equal(finalRejection.ok, true);
    assert.deepEqual(await decide(approverC, rejectedId, 'approved', 'Late approval.'), { ok: false, error: { code: 'conflict' } });
    const requesterView = await withOrganization(app, rejectionRequester, (transaction) => listApprovalRequestsForSubject(
      rejectionRequester, { action, subjectId: rejectionSubject }, new PostgresPolicyApprovalRequestRepository(transaction),
    ));
    assert.equal(requesterView.ok, true);
    if (requesterView.ok) {
      assert.deepEqual(new Set(requesterView.value.flatMap((item) => item.reasons)), new Set(['The record is incomplete.', 'The role is not supported.']));
      assert.ok(requesterView.value.every((item) => item.requestDecision === 'rejected' && !item.actionable));
    }
  } finally {
    for (const tenantId of [organizationId, otherOrganizationId]) {
      await withOrganization(owner, { organizationId: tenantId }, async (_transaction, client) => {
        await client.query('DELETE FROM organization.workspaces WHERE organization_id = $1', [tenantId]);
      });
    }
    await Promise.all([owner.close(), app.close()]);
  }
});
