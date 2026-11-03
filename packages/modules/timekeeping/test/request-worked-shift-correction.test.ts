import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import { requestWorkedShiftCorrection } from '../src/application/request-worked-shift-correction.js';

const employeeContext: ExecutionContext = {
  organizationId: 'organization-a' as ExecutionContext['organizationId'],
  principal: {
    id: 'employee-a' as ExecutionContext['principal']['id'],
    kind: 'user',
    permissions: ['timekeeping.shift.correction.request.own'],
  },
  now: new Date('2026-01-15T00:00:00.000Z'),
};

const correctionInput = {
  workedShiftId: '00000000-0000-4000-8000-000000000001',
  startedAt: '2026-01-14T08:45:00.000Z',
  endedAt: '2026-01-14T17:45:00.000Z',
  unpaidBreakMinutes: 45,
  reason: 'The submitted start and end times do not match the employee time record.',
};

test('an employee requests replacement shift times and break with a reason for their submitted time record', async () => {
  const pendingRequest = {
    id: 'correction-a',
    workedShiftId: correctionInput.workedShiftId,
    submittedShift: {
      startedAt: '2026-01-14T09:00:00.000Z',
      endedAt: '2026-01-14T17:30:00.000Z',
      unpaidBreakMinutes: 30,
      status: 'submitted',
      recordedAt: new Date('2026-01-15T00:00:00.000Z'),
    },
    proposedShift: {
      startedAt: correctionInput.startedAt,
      endedAt: correctionInput.endedAt,
      unpaidBreakMinutes: correctionInput.unpaidBreakMinutes,
    },
    status: 'pending',
    reason: correctionInput.reason,
    requestedAt: employeeContext.now,
    decisionHistory: [{
      eventId: 'event-a',
      eventType: 'requested',
      status: 'pending',
      proposedShift: {
        startedAt: correctionInput.startedAt,
        endedAt: correctionInput.endedAt,
        unpaidBreakMinutes: correctionInput.unpaidBreakMinutes,
      },
      reason: correctionInput.reason,
      recordedAt: employeeContext.now,
    }],
  };
  let recordedRequest: unknown;
  const result = await requestWorkedShiftCorrection(employeeContext, correctionInput, {
    async createRequest(organizationId, employeePrincipalId, workedShiftId, proposedShift, reason, requestedAt) {
      assert.equal(organizationId, employeeContext.organizationId);
      assert.equal(employeePrincipalId, employeeContext.principal.id);
      assert.equal(workedShiftId, correctionInput.workedShiftId);
      assert.deepEqual(proposedShift, {
        startedAt: correctionInput.startedAt,
        endedAt: correctionInput.endedAt,
        unpaidBreakMinutes: correctionInput.unpaidBreakMinutes,
      });
      assert.equal(reason, correctionInput.reason);
      assert.equal(requestedAt.getTime(), employeeContext.now.getTime());
      recordedRequest = pendingRequest;
      return { kind: 'created', correction: pendingRequest as never };
    },
  });

  assert.deepEqual(result, { ok: true, value: recordedRequest });
  assert.equal((recordedRequest as { status: string }).status, 'pending');
  assert.deepEqual((recordedRequest as { submittedShift: unknown }).submittedShift, {
    startedAt: '2026-01-14T09:00:00.000Z',
    endedAt: '2026-01-14T17:30:00.000Z',
    unpaidBreakMinutes: 30,
    status: 'submitted',
    recordedAt: employeeContext.now,
  });
});

test('an employee must explain why their submitted shift needs correction', async () => {
  let requestRecorded = false;
  const result = await requestWorkedShiftCorrection(employeeContext, {
    ...correctionInput,
    reason: '  ',
  }, {
    async createRequest() {
      requestRecorded = true;
      return { kind: 'not_found' };
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
  assert.equal(requestRecorded, false);
});

test('a time correction cannot replace a shift with an end time before its start time', async () => {
  let requestRecorded = false;
  const result = await requestWorkedShiftCorrection(employeeContext, {
    ...correctionInput,
    startedAt: '2026-01-14T17:45:00.000Z',
    endedAt: '2026-01-14T08:45:00.000Z',
  }, {
    async createRequest() {
      requestRecorded = true;
      return { kind: 'not_found' };
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
  assert.equal(requestRecorded, false);
});

test('a time correction must include a non-negative whole-number unpaid break', async () => {
  for (const unpaidBreakMinutes of [undefined, -1, 1.5]) {
    let requestRecorded = false;
    const result = await requestWorkedShiftCorrection(employeeContext, {
      ...correctionInput,
      unpaidBreakMinutes,
    }, {
      async createRequest() {
        requestRecorded = true;
        return { kind: 'not_found' };
      },
    });

    assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
    assert.equal(requestRecorded, false);
  }
});


test('an employee without time-correction authority cannot request a change to a submitted shift', async () => {
  let requestRecorded = false;
  const result = await requestWorkedShiftCorrection({
    ...employeeContext,
    principal: { ...employeeContext.principal, permissions: [] },
  }, correctionInput, {
    async createRequest() {
      requestRecorded = true;
      return { kind: 'not_found' };
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(requestRecorded, false);
});

test('a client identity cannot request a time correction as an employee', async () => {
  let requestRecorded = false;
  const result = await requestWorkedShiftCorrection({
    ...employeeContext,
    principal: { ...employeeContext.principal, kind: 'client' },
  }, correctionInput, {
    async createRequest() {
      requestRecorded = true;
      return { kind: 'not_found' };
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(requestRecorded, false);
});
