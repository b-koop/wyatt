import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import { configureApprovalRequirement, type ApprovalRequirementRepository } from '../src/application/approval-requirement.js';
import { MANAGE_APPROVAL_POLICY_PERMISSION, type ApprovalRequirement } from '../src/contracts.js';

const organizationId = '00000000-0000-4000-8000-000000000001' as ExecutionContext['organizationId'];
const administratorId = '00000000-0000-4000-8000-000000000002' as ExecutionContext['principal']['id'];
const approverId = '00000000-0000-4000-8000-000000000003';
const input = {
  action: 'recruiting.vacancy.publish',
  name: 'Hiring manager approval',
  approverPrincipalId: approverId,
};

function context(permissions: readonly string[] = [MANAGE_APPROVAL_POLICY_PERMISSION]): ExecutionContext {
  return {
    organizationId,
    principal: { id: administratorId, kind: 'user', permissions },
    now: new Date('2026-01-02T00:00:00.000Z'),
  };
}

function repository(): ApprovalRequirementRepository & { created?: ApprovalRequirement; calls: number } {
  const store: ApprovalRequirementRepository & { created?: ApprovalRequirement; calls: number } = {
    calls: 0,
    async create(orgId, requirement, configuredByPrincipalId, configuredAt) {
      store.calls += 1;
      store.created = {
        id: '00000000-0000-4000-8000-000000000004',
        organizationId: orgId,
        ...requirement,
        approverPrincipalId: requirement.approverPrincipalId as ApprovalRequirement['approverPrincipalId'],
        configuredByPrincipalId,
        configuredAt,
      };
      return store.created;
    },
  };
  return store;
}

test('an organization policy administrator names the required approval and assigns its approver', async () => {
  const store = repository();
  const result = await configureApprovalRequirement(context(), input, store);

  assert.deepEqual(result, {
    ok: true,
    value: {
      id: '00000000-0000-4000-8000-000000000004',
      organizationId,
      ...input,
      approverPrincipalId: approverId,
      configuredByPrincipalId: administratorId,
      configuredAt: context().now,
    },
  });
});

test('a principal without approval-policy authority cannot configure an organization requirement', async () => {
  const store = repository();
  const result = await configureApprovalRequirement(context([]), input, store);

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(store.calls, 0);
});

test('a client identity cannot configure an approval requirement even with policy permission', async () => {
  const store = repository();
  const result = await configureApprovalRequirement({
    ...context(),
    principal: { id: administratorId, kind: 'client', permissions: [MANAGE_APPROVAL_POLICY_PERMISSION] },
  }, input, store);

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(store.calls, 0);
});

test('an approval requirement with an unsafe name, invalid action, or invalid approver is rejected before persistence', async () => {
  for (const candidate of [
    { ...input, name: ' \n' },
    { ...input, name: 'Approval\u0000required' },
    { ...input, action: 'recruiting vacancy publish' },
    { ...input, approverPrincipalId: 'not-a-principal' },
  ]) {
    const store = repository();
    const result = await configureApprovalRequirement(context(), candidate, store);

    assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
    assert.equal(store.calls, 0);
  }
});
