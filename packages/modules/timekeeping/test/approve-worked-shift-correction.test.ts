import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import { approveWorkedShiftCorrection } from '../src/application/approve-worked-shift-correction.js';

const reviewerContext: ExecutionContext = {
  organizationId: 'organization-a' as ExecutionContext['organizationId'],
  principal: {
    id: 'approver-a' as ExecutionContext['principal']['id'],
    kind: 'user',
    permissions: ['timekeeping.shift.correction.review', 'timekeeping.shift.correction.approve'],
  },
  now: new Date('2026-01-15T00:00:00.000Z'),
};

const correctionRequestId = '00000000-0000-4000-8000-000000000001';
const originalShift = {
  startedAt: '2026-01-14T09:00:00.000Z',
  endedAt: '2026-01-14T17:30:00.000Z',
  unpaidBreakMinutes: 30,
  status: 'submitted' as const,
  recordedAt: new Date('2026-01-14T18:00:00.000Z'),
};
const approvedShift = {
  startedAt: '2026-01-14T08:45:00.000Z',
  endedAt: '2026-01-14T17:45:00.000Z',
  unpaidBreakMinutes: 45,
};
const approvedCorrection = {
  id: correctionRequestId,
  workedShiftId: '00000000-0000-4000-8000-000000000002',
  submittedShift: originalShift,
  proposedShift: approvedShift,
  status: 'approved' as const,
  reason: 'The submitted shift does not match the employee time record.',
  requestedAt: new Date('2026-01-14T19:00:00.000Z'),
  decisionHistory: [
    {
      eventId: '00000000-0000-4000-8000-000000000003',
      eventType: 'requested' as const,
      status: 'pending' as const,
      proposedShift: approvedShift,
      reason: 'The submitted shift does not match the employee time record.',
      recordedAt: new Date('2026-01-14T19:00:00.000Z'),
    },
    {
      eventId: '00000000-0000-4000-8000-000000000004',
      eventType: 'approved' as const,
      status: 'approved' as const,
      proposedShift: approvedShift,
      recordedAt: reviewerContext.now,
    },
  ],
};

test('an authorized approver can approve pending replacement values without changing the submitted shift', async () => {
  let approval: unknown;
  const result = await approveWorkedShiftCorrection(reviewerContext, { correctionRequestId }, {
    async approveCorrection(organizationId, reviewerPrincipalId, requestId, approvedAt) {
      approval = { organizationId, reviewerPrincipalId, requestId, approvedAt };
      return { kind: 'approved', correction: approvedCorrection };
    },
  });

  assert.deepEqual(result, { ok: true, value: approvedCorrection });
  assert.deepEqual(approval, {
    organizationId: reviewerContext.organizationId,
    reviewerPrincipalId: reviewerContext.principal.id,
    requestId: correctionRequestId,
    approvedAt: reviewerContext.now,
  });
  assert.deepEqual(approvedCorrection.submittedShift, originalShift);
  assert.deepEqual(approvedCorrection.decisionHistory.map(({ eventType }) => eventType), ['requested', 'approved']);
});

test('a reviewer without correction-approval authority cannot decide a time correction', async () => {
  let decisionRecorded = false;
  const result = await approveWorkedShiftCorrection({
    ...reviewerContext,
    principal: { ...reviewerContext.principal, permissions: ['timekeeping.shift.correction.review'] },
  }, { correctionRequestId }, {
    async approveCorrection() {
      decisionRecorded = true;
      return { kind: 'approved', correction: approvedCorrection };
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(decisionRecorded, false);
});

test('a client identity cannot approve an employee time correction', async () => {
  let decisionRecorded = false;
  const result = await approveWorkedShiftCorrection({
    ...reviewerContext,
    principal: { ...reviewerContext.principal, kind: 'client' },
  }, { correctionRequestId }, {
    async approveCorrection() {
      decisionRecorded = true;
      return { kind: 'approved', correction: approvedCorrection };
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(decisionRecorded, false);
});

test('an approver cannot approve a correction request from another organization', async () => {
  const result = await approveWorkedShiftCorrection(reviewerContext, { correctionRequestId }, {
    async approveCorrection() {
      return { kind: 'not_found' };
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'not_found' } });
});

test('an approver cannot approve a correction that already has a decision', async () => {
  const result = await approveWorkedShiftCorrection(reviewerContext, { correctionRequestId }, {
    async approveCorrection() {
      return { kind: 'conflict' };
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'conflict' } });
});

test('an approval request must identify a correction with a valid UUID', async () => {
  let decisionRecorded = false;
  const result = await approveWorkedShiftCorrection(reviewerContext, { correctionRequestId: 'correction-1' }, {
    async approveCorrection() {
      decisionRecorded = true;
      return { kind: 'approved', correction: approvedCorrection };
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
  assert.equal(decisionRecorded, false);
});
