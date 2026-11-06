import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import { declineWorkedShiftCorrection } from '../src/application/decline-worked-shift-correction.js';

const reviewerContext: ExecutionContext = {
  organizationId: 'organization-a' as ExecutionContext['organizationId'],
  principal: {
    id: 'approver-a' as ExecutionContext['principal']['id'],
    kind: 'user',
    permissions: ['timekeeping.shift.correction.decline'],
  },
  now: new Date('2026-01-15T00:00:00.000Z'),
};

const correctionRequestId = '00000000-0000-4000-8000-000000000001';
const reviewerReason = 'The submitted shift values cannot be confirmed from the available time record.';
const originalShift = {
  startedAt: '2026-01-14T09:00:00.000Z',
  endedAt: '2026-01-14T17:30:00.000Z',
  unpaidBreakMinutes: 30,
  status: 'submitted' as const,
  recordedAt: new Date('2026-01-14T18:00:00.000Z'),
};
const proposedShift = {
  startedAt: '2026-01-14T08:45:00.000Z',
  endedAt: '2026-01-14T17:45:00.000Z',
  unpaidBreakMinutes: 45,
};
const declinedCorrection = {
  id: correctionRequestId,
  workedShiftId: '00000000-0000-4000-8000-000000000002',
  submittedShift: originalShift,
  proposedShift,
  status: 'declined' as const,
  reason: 'The submitted start and end times do not match the employee time record.',
  requestedAt: new Date('2026-01-14T19:00:00.000Z'),
  decisionHistory: [
    {
      eventId: '00000000-0000-4000-8000-000000000003',
      eventType: 'requested' as const,
      status: 'pending' as const,
      proposedShift,
      reason: 'The submitted start and end times do not match the employee time record.',
      recordedAt: new Date('2026-01-14T19:00:00.000Z'),
    },
    {
      eventId: '00000000-0000-4000-8000-000000000004',
      eventType: 'declined' as const,
      status: 'declined' as const,
      proposedShift,
      reason: reviewerReason,
      recordedAt: reviewerContext.now,
    },
  ],
};

const declineInput = { correctionRequestId, reason: reviewerReason };

test('an authorized approver can decline a pending correction with a reason without changing the submitted shift', async () => {
  let decision: unknown;
  const result = await declineWorkedShiftCorrection(reviewerContext, declineInput, {
    async declineCorrection(organizationId, reviewerPrincipalId, requestId, reason, declinedAt) {
      decision = { organizationId, reviewerPrincipalId, requestId, reason, declinedAt };
      return { kind: 'declined', correction: declinedCorrection };
    },
  });

  assert.deepEqual(result, { ok: true, value: declinedCorrection });
  assert.deepEqual(decision, {
    organizationId: reviewerContext.organizationId,
    reviewerPrincipalId: reviewerContext.principal.id,
    requestId: correctionRequestId,
    reason: reviewerReason,
    declinedAt: reviewerContext.now,
  });
  assert.deepEqual(declinedCorrection.submittedShift, originalShift);
  assert.deepEqual(declinedCorrection.decisionHistory.map(({ eventType }) => eventType), ['requested', 'declined']);
  assert.equal(declinedCorrection.decisionHistory[1]?.reason, reviewerReason);
});

test('a reviewer without correction-decline authority cannot decide a time correction', async () => {
  let decisionRecorded = false;
  const result = await declineWorkedShiftCorrection({
    ...reviewerContext,
    principal: {
      ...reviewerContext.principal,
      permissions: ['timekeeping.shift.correction.review'],
    },
  }, declineInput, {
    async declineCorrection() {
      decisionRecorded = true;
      return { kind: 'declined', correction: declinedCorrection };
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(decisionRecorded, false);
});

test('a client identity cannot decline an employee time correction', async () => {
  let decisionRecorded = false;
  const result = await declineWorkedShiftCorrection({
    ...reviewerContext,
    principal: { ...reviewerContext.principal, kind: 'client' },
  }, declineInput, {
    async declineCorrection() {
      decisionRecorded = true;
      return { kind: 'declined', correction: declinedCorrection };
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(decisionRecorded, false);
});

test('a correction decline requires a non-blank reason without control characters', async () => {
  let decisionRecorded = false;
  for (const reason of ['', '   ', 'reason\nwith control character']) {
    const result = await declineWorkedShiftCorrection(reviewerContext, { correctionRequestId, reason }, {
      async declineCorrection() {
        decisionRecorded = true;
        return { kind: 'declined', correction: declinedCorrection };
      },
    });

    assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
  }
  assert.equal(decisionRecorded, false);
});

test('a correction decline request must identify a correction with a valid UUID', async () => {
  let decisionRecorded = false;
  const result = await declineWorkedShiftCorrection(reviewerContext, {
    correctionRequestId: 'correction-1',
    reason: reviewerReason,
  }, {
    async declineCorrection() {
      decisionRecorded = true;
      return { kind: 'declined', correction: declinedCorrection };
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
  assert.equal(decisionRecorded, false);
});

test('an approver cannot decline a correction request from another organization', async () => {
  const result = await declineWorkedShiftCorrection(reviewerContext, declineInput, {
    async declineCorrection() {
      return { kind: 'not_found' };
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'not_found' } });
});

test('an approver cannot decline a correction that already has a decision', async () => {
  const result = await declineWorkedShiftCorrection(reviewerContext, declineInput, {
    async declineCorrection() {
      return { kind: 'conflict' };
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'conflict' } });
});
