import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import { assignBusinessNeedRequest } from '../src/application/assign-business-need-request.ts';
import { getAssignedBusinessNeedRequest, getAssignedBusinessNeedRequestQueue } from '../src/application/assigned-business-need-request.ts';

const organizationId = '10000000-0000-4000-8000-000000000001' as ExecutionContext['organizationId'];
const requestId = '20000000-0000-4000-8000-000000000001';
const request = {
  id: requestId,
  item: 'laptops',
  quantity: 2,
  workSite: 'Harbor office',
  requestingTeam: 'Design',
  purpose: 'Replace shared workstations',
  requesterPrincipalId: 'requester' as ExecutionContext['principal']['id'],
  status: 'pending_review' as const,
  createdAt: new Date('2026-01-01T00:00:00Z'),
};
const admin = (permissions: string[]): ExecutionContext => ({
  organizationId,
  principal: { id: 'approver' as ExecutionContext['principal']['id'], kind: 'user', permissions },
  now: new Date('2026-01-02T00:00:00Z'),
});

test('assignment requires assignment authority and preserves the pending decision', async () => {
  let assignee: string | undefined;
  const repository = { assign: async (_ctx: ExecutionContext, input: { requestId: string; approverPrincipalId: string }) => {
    assert.equal(input.requestId, requestId); assignee = input.approverPrincipalId; return request;
  } };
  const denied = await assignBusinessNeedRequest(admin([]), { requestId, approverPrincipalId: 'approver' }, repository);
  assert.equal(denied.ok, false);
  const assigned = await assignBusinessNeedRequest(admin(['procurement.request.assign']), { requestId, approverPrincipalId: 'approver' }, repository);
  assert.equal(assigned.ok, true);
  assert.equal(assignee, 'approver');
  if (assigned.ok) assert.equal(assigned.value.status, 'pending_review');
});

test('queue and detail require assigned-read authority and return only requests assigned to this principal', async () => {
  let queueReads = 0;
  const repository = {
    listAssigned: async (ctx: ExecutionContext) => { queueReads++; return ctx.principal.id === 'approver' ? [request] : []; },
    getAssigned: async (ctx: ExecutionContext, id: string) => id === requestId && ctx.principal.id === 'approver' ? request : undefined,
  };
  const denied = await getAssignedBusinessNeedRequestQueue(admin([]), undefined, repository);
  assert.equal(denied.ok, false);
  assert.equal(queueReads, 0);
  const queue = await getAssignedBusinessNeedRequestQueue(admin(['procurement.request.read_assigned']), undefined, repository);
  assert.deepEqual(queue.ok && queue.value.map((item) => item.id), [requestId]);
  const detail = await getAssignedBusinessNeedRequest(admin(['procurement.request.read_assigned']), { requestId }, repository);
  assert.equal(detail.ok && detail.value.requestingTeam, 'Design');
  const unassigned = await getAssignedBusinessNeedRequest(admin(['procurement.request.read_assigned']), { requestId }, {
    getAssigned: async () => undefined,
  });
  assert.equal(unassigned.ok, false);
});
