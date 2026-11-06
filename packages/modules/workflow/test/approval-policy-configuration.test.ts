import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import { configureApprovalGroup, configureApprovalPolicy, type ApprovalPolicyConfigurationRepository } from '../src/application/configure-approval-policy.ts';
import { MANAGE_APPROVAL_POLICY_PERMISSION } from '../src/contracts.ts';

const organizationId = '00000000-0000-4000-8000-000000000001' as ExecutionContext['organizationId'];
const administratorId = '00000000-0000-4000-8000-000000000002' as ExecutionContext['principal']['id'];
const approverId = '00000000-0000-4000-8000-000000000003';
const groupId = '00000000-0000-4000-8000-000000000004';
const action = 'workforce.employee-profile-correction.approve';

function context(permissions: readonly string[] = [MANAGE_APPROVAL_POLICY_PERMISSION]): ExecutionContext {
  return { organizationId, principal: { id: administratorId, kind: 'user', permissions }, now: new Date('2026-01-02T00:00:00.000Z') };
}

function repository(): ApprovalPolicyConfigurationRepository & { calls: number } {
  return {
    calls: 0,
    async createGroup(orgId, input, configuredByPrincipalId, configuredAt) {
      this.calls += 1;
      return { id: groupId, organizationId: orgId, ...input, approverPrincipalIds: input.approverPrincipalIds as never, configuredByPrincipalId, configuredAt };
    },
    async savePolicy(orgId, input, configuredByPrincipalId, configuredAt) {
      this.calls += 1;
      return { organizationId: orgId, ...input, configuredByPrincipalId, configuredAt };
    },
  };
}

test('an organization policy administrator creates a reusable group with assigned members', async () => {
  const store = repository();
  const result = await configureApprovalGroup(context(), { name: 'Reviewers', approverPrincipalIds: [approverId] }, store);
  assert.equal(result.ok, true);
  if (result.ok) assert.deepEqual(result.value.approverPrincipalIds, [approverId]);
  assert.equal(store.calls, 1);
});

test('an organization policy administrator configures a recursive approval rule', async () => {
  const store = repository();
  const expression = { allOf: [{ groupId, mode: 'oneOf' as const }] };
  const result = await configureApprovalPolicy(context(), { action, expression }, store);
  assert.deepEqual(result, { ok: true, value: { organizationId, action, expression, configuredByPrincipalId: administratorId, configuredAt: context().now } });
});

test('approval groups and policies reject unauthorized or malformed input before persistence', async () => {
  const candidates: unknown[] = [
    { name: 'Empty', approverPrincipalIds: [] },
    { name: 'Duplicate', approverPrincipalIds: [approverId, approverId] },
  ];
  for (const candidate of candidates) {
    const store = repository();
    assert.deepEqual(await configureApprovalGroup(context(), candidate, store), { ok: false, error: { code: 'invalid_input' } });
    assert.equal(store.calls, 0);
  }
  for (const expression of [{ allOf: [] }, { oneOf: [] }, { allOf: [{ groupId }] }]) {
    const store = repository();
    assert.deepEqual(await configureApprovalPolicy(context(), { action, expression }, store), { ok: false, error: { code: 'invalid_input' } });
    assert.equal(store.calls, 0);
  }
  const forbidden = repository();
  assert.deepEqual(await configureApprovalGroup(context([]), { name: 'Reviewers', approverPrincipalIds: [approverId] }, forbidden), { ok: false, error: { code: 'forbidden' } });
  assert.equal(forbidden.calls, 0);
});
