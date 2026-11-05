import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import { decidePolicyApprovalRequest, requestPolicyApproval, type PolicyApprovalAssignment, type PolicyApprovalRequestRepository, DECIDE_APPROVAL_PERMISSION, REQUEST_APPROVAL_PERMISSION } from '../src/application/approval-policy-request.ts';
import type { ApprovalRule, RequestDecidedEvent } from '../src/contracts.ts';

const organizationId = '00000000-0000-4000-8000-000000000001' as ExecutionContext['organizationId'];
const requesterId = '00000000-0000-4000-8000-000000000002' as ExecutionContext['principal']['id'];
const approverA = '00000000-0000-4000-8000-000000000003' as ExecutionContext['principal']['id'];
const approverB = '00000000-0000-4000-8000-000000000004' as ExecutionContext['principal']['id'];
const requestId = '00000000-0000-4000-8000-000000000005';
const subjectId = '00000000-0000-4000-8000-000000000006';
const groupId = '00000000-0000-4000-8000-000000000007';
const action = 'workforce.employee-profile-correction.approve';
const now = new Date('2026-01-02T00:00:00Z');
const rule: ApprovalRule = { allOf: [{ groupId, mode: 'oneOf' }] };

function context(principalId = requesterId, permissions: readonly string[] = [REQUEST_APPROVAL_PERMISSION]): ExecutionContext {
  return { organizationId, principal: { id: principalId, kind: 'user', permissions }, now };
}

function repository(): PolicyApprovalRequestRepository & { calls: number; assignments: PolicyApprovalAssignment[] } {
  const store: PolicyApprovalRequestRepository & { calls: number; assignments: PolicyApprovalAssignment[] } = {
    calls: 0,
    assignments: [approverA, approverB].map((approverPrincipalId) => ({
      requestId, action, subjectId, approverPrincipalId, decision: null, requestDecision: null, reasons: [],
      requestedAt: now, decidedAt: null, reason: null, actionable: true, groupId, mode: 'oneOf',
    })),
    async createForPolicy() { store.calls += 1; return store.assignments; },
    async listForSubject() { return store.assignments; },
    async findRequester() { return requesterId; },
    async decide(_org, id, principalId, decision, reason, decidedAt) {
      const index = store.assignments.findIndex((item) => item.requestId === id && item.approverPrincipalId === principalId && item.actionable);
      if (index < 0) return undefined;
      const assignment = store.assignments[index]!;
      store.assignments[index] = { ...assignment, decision, reason: decision === 'rejected' ? reason : null, decidedAt };
      const approved = store.assignments.some((item) => item.decision === 'approved');
      const pending = store.assignments.some((item) => item.decision === null);
      const status = approved ? 'approved' : pending ? 'pending' : 'rejected';
      if (status !== 'pending') store.assignments = store.assignments.map((item) => ({
        ...item, actionable: false, requestDecision: status, reasons: status === 'rejected' ? store.assignments.flatMap((vote) => vote.reason ? [vote.reason] : []) : [],
      }));
      return { assignments: store.assignments, expression: rule, finalReasons: status === 'rejected' ? store.assignments.flatMap((item) => item.reason ? [item.reason] : []) : [], status };
    },
  };
  return store;
}

test('direct approval requests require the workflow request permission', async () => {
  const store = repository();
  assert.deepEqual(await requestPolicyApproval(context(requesterId, []), { action, subjectId }, store), { ok: false, error: { code: 'forbidden' } });
  assert.equal(store.calls, 0);
});

test('a final oneOf decision closes remaining assignments and publishes one final event', async () => {
  const store = repository();
  const events: RequestDecidedEvent[] = [];
  const publish = async (event: RequestDecidedEvent) => { events.push(event); };
  const result = await decidePolicyApprovalRequest(context(approverA, [DECIDE_APPROVAL_PERMISSION]), { requestId, decision: 'approved', reason: 'Evidence verified.' }, store, publish);
  assert.equal(result.ok, true);
  assert.equal(store.assignments.every((item) => !item.actionable), true);
  assert.equal(events.length, 1);
  assert.deepEqual(events[0]?.payload, { action, subjectId, decision: 'approved', reasons: [] });
  const late = await decidePolicyApprovalRequest(context(approverB, [DECIDE_APPROVAL_PERMISSION]), { requestId, decision: 'rejected', reason: 'Late decision.' }, store, publish);
  assert.deepEqual(late, { ok: false, error: { code: 'conflict' } });
  assert.equal(events.length, 1);
});
