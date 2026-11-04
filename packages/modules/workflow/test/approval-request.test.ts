import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import { decideApprovalRequest, requestApproval, type ApprovalRequestRepository, DECIDE_APPROVAL_PERMISSION, REQUEST_APPROVAL_PERMISSION } from '../src/application/approval-request.js';
import type { ApprovalRequest } from '../src/contracts.js';

const orgId = '00000000-0000-4000-8000-000000000001' as ExecutionContext['organizationId'];
const requesterId = '00000000-0000-4000-8000-000000000002' as ExecutionContext['principal']['id'];
const approverId = '00000000-0000-4000-8000-000000000003' as ExecutionContext['principal']['id'];
const subjectId = '00000000-0000-4000-8000-000000000004';
const requestId = '00000000-0000-4000-8000-000000000005';
const at = new Date('2026-01-02T00:00:00Z');
const request: ApprovalRequest = {
  id: requestId, organizationId: orgId, action: 'recruiting.selection.approve', subjectId,
  requirementId: '00000000-0000-4000-8000-000000000006', approverPrincipalId: approverId,
  requestedByPrincipalId: requesterId, requestedAt: at, decision: null, decidedAt: null,
};

function context(principalId = requesterId, permissions: readonly string[] = [REQUEST_APPROVAL_PERMISSION]): ExecutionContext {
  return { organizationId: orgId, principal: { id: principalId, kind: 'user', permissions }, now: at };
}
function repository(): ApprovalRequestRepository & { requests: ApprovalRequest[]; decisionCalls: number } {
  const store = {
    requests: [request], decisionCalls: 0,
    async createForRequirements(organizationId: typeof orgId, input: { action: string; subjectId: string }, requesterPrincipalId: typeof requesterId, requestedAt: Date) {
      return [ { ...request, organizationId, action: input.action, subjectId: input.subjectId, requestedByPrincipalId: requesterPrincipalId, requestedAt } ];
    },
    async find(_organizationId: typeof orgId, id: string) { return store.requests.find((item) => item.id === id); },
    async decide(_organizationId: typeof orgId, id: string, decision: 'approved' | 'rejected', decidedAt: Date) {
      store.decisionCalls += 1;
      const i = store.requests.findIndex((item) => item.id === id);
      if (i < 0 || store.requests[i]?.decision !== null) return undefined;
      store.requests[i] = { ...store.requests[i]!, decision, decidedAt };
      return store.requests[i];
    },
  };
  return store;
}

test('requestApproval creates a request for each configured requirement', async () => {
  const store = repository();
  const result = await requestApproval(context(), { action: request.action, subjectId }, store);
  assert.equal(result.ok, true);
  if (result.ok) assert.deepEqual(result.value.map(({ requirementId, requestedByPrincipalId }) => [requirementId, requestedByPrincipalId]), [[request.requirementId, requesterId]]);
});

test('requestApproval requires its permission and validates the typed payload', async () => {
  const store = repository();
  assert.deepEqual(await requestApproval(context(requesterId, []), { action: request.action, subjectId }, store), { ok: false, error: { code: 'forbidden' } });
  assert.deepEqual(await requestApproval(context(), { action: request.action, subjectId: 'bad' }, store), { ok: false, error: { code: 'invalid_input' } });
});

test('decideApprovalRequest authorizes only the assigned named approver', async () => {
  const store = repository();
  const wrongApprover = await decideApprovalRequest(context(requesterId, [DECIDE_APPROVAL_PERMISSION]), { requestId, decision: 'approved' }, store);
  assert.deepEqual(wrongApprover, { ok: false, error: { code: 'forbidden' } });
  const unauthorized = await decideApprovalRequest(context(approverId, []), { requestId, decision: 'approved' }, store);
  assert.deepEqual(unauthorized, { ok: false, error: { code: 'forbidden' } });
  const approved = await decideApprovalRequest(context(approverId, [DECIDE_APPROVAL_PERMISSION]), { requestId, decision: 'approved' }, store);
  assert.equal(approved.ok, true);
  const repeated = await decideApprovalRequest(context(approverId, [DECIDE_APPROVAL_PERMISSION]), { requestId, decision: 'rejected' }, store);
  assert.deepEqual(repeated, { ok: false, error: { code: 'conflict' } });
  assert.equal(store.decisionCalls, 1);
});

test('a requester cannot decide their own approval request', async () => {
  const ownRequest = { ...request, approverPrincipalId: requesterId };
  const store = repository();
  store.requests[0] = ownRequest;
  const result = await decideApprovalRequest(context(requesterId, [DECIDE_APPROVAL_PERMISSION]), { requestId, decision: 'approved' }, store);
  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(store.decisionCalls, 0);
});
