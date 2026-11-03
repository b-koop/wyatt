import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import { getPendingWorkedShiftCorrection } from '../src/application/get-pending-worked-shift-correction.js';

const reviewerContext: ExecutionContext = {
  organizationId: 'organization-a' as ExecutionContext['organizationId'],
  principal: {
    id: 'approver-a' as ExecutionContext['principal']['id'],
    kind: 'user',
    permissions: ['timekeeping.shift.correction.review'],
  },
  now: new Date('2026-01-15T00:00:00.000Z'),
};

const correctionRequestId = '00000000-0000-4000-8000-000000000001';

test('an authorized approver can review the pending shift correction with its reason and request history', async () => {
  const pendingCorrection = {
    id: correctionRequestId,
    workedShiftId: '00000000-0000-4000-8000-000000000002',
    submittedShift: {
      startedAt: '2026-01-14T09:00:00.000Z',
      endedAt: '2026-01-14T17:30:00.000Z',
      unpaidBreakMinutes: 30,
      status: 'submitted',
      recordedAt: new Date('2026-01-15T00:00:00.000Z'),
    },
    proposedShift: {
      startedAt: '2026-01-14T08:45:00.000Z',
      endedAt: '2026-01-14T17:45:00.000Z',
      unpaidBreakMinutes: 45,
    },
    status: 'pending',
    reason: 'The submitted shift does not match the employee time record.',
    requestedAt: new Date('2026-01-15T00:00:00.000Z'),
    decisionHistory: [{
      eventId: '00000000-0000-4000-8000-000000000003',
      eventType: 'requested',
      status: 'pending',
      proposedShift: {
        startedAt: '2026-01-14T08:45:00.000Z',
        endedAt: '2026-01-14T17:45:00.000Z',
        unpaidBreakMinutes: 45,
      },
      reason: 'The submitted shift does not match the employee time record.',
      recordedAt: new Date('2026-01-15T00:00:00.000Z'),
    }],
  };
  const result = await getPendingWorkedShiftCorrection(reviewerContext, {
    correctionRequestId,
  }, {
    async findPendingCorrection(organizationId, requestId) {
      assert.equal(organizationId, reviewerContext.organizationId);
      assert.equal(requestId, correctionRequestId);
      return pendingCorrection as never;
    },
  });

  assert.deepEqual(result, { ok: true, value: pendingCorrection });
  assert.equal(pendingCorrection.status, 'pending');
  assert.equal(pendingCorrection.reason, 'The submitted shift does not match the employee time record.');
  assert.equal(pendingCorrection.decisionHistory[0]?.eventType, 'requested');
});

test('a person without correction-review authority cannot view a pending shift correction', async () => {
  let correctionRead = false;
  const result = await getPendingWorkedShiftCorrection({
    ...reviewerContext,
    principal: { ...reviewerContext.principal, permissions: [] },
  }, { correctionRequestId }, {
    async findPendingCorrection() {
      correctionRead = true;
      return undefined;
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(correctionRead, false);
});

test('a client identity cannot review a pending time correction as an approver', async () => {
  let correctionRead = false;
  const result = await getPendingWorkedShiftCorrection({
    ...reviewerContext,
    principal: { ...reviewerContext.principal, kind: 'client' },
  }, { correctionRequestId }, {
    async findPendingCorrection() {
      correctionRead = true;
      return undefined;
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(correctionRead, false);
});

test('an approver cannot review a correction after it is no longer pending', async () => {
  const result = await getPendingWorkedShiftCorrection(reviewerContext, { correctionRequestId }, {
    async findPendingCorrection() {
      return undefined;
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'not_found' } });
});
