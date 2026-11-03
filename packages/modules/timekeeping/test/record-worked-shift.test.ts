import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import { recordWorkedShift } from '../src/application/record-worked-shift.js';

test('an employee can review recorded shift times, unpaid break, and submitted status', async () => {
  const context: ExecutionContext = {
    organizationId: 'organization-a' as ExecutionContext['organizationId'],
    principal: {
      id: 'employee-a' as ExecutionContext['principal']['id'],
      kind: 'user',
      permissions: ['timekeeping.shift.record'],
    },
    now: new Date('2026-01-15T00:00:00.000Z'),
  };
  const shift = {
    startedAt: '2026-01-14T09:00:00.000Z',
    endedAt: '2026-01-14T17:30:00.000Z',
    unpaidBreakMinutes: 30,
  };
  let persisted: unknown;

  const result = await recordWorkedShift(context, shift, {
    async create(organizationId, employeePrincipalId, input, recordedAt) {
      persisted = {
        id: 'shift-a',
        organizationId,
        employeePrincipalId,
        ...input,
        status: 'submitted',
        recordedAt,
      };
      return persisted as never;
    },
  });

  assert.deepEqual(result, { ok: true, value: persisted });
  assert.equal((persisted as { startedAt: string }).startedAt, shift.startedAt);
  assert.equal((persisted as { endedAt: string }).endedAt, shift.endedAt);
  assert.equal((persisted as { unpaidBreakMinutes: number }).unpaidBreakMinutes, shift.unpaidBreakMinutes);
  assert.equal((persisted as { status: string }).status, 'submitted');
});

test('an employee without timekeeping authority cannot persist a shift', async () => {

  let persisted = false;
  const result = await recordWorkedShift({
    organizationId: 'organization-a' as ExecutionContext['organizationId'],
    principal: {
      id: 'employee-a' as ExecutionContext['principal']['id'],
      kind: 'user',
      permissions: [],
    },
    now: new Date('2026-01-15T00:00:00.000Z'),
  }, {
    startedAt: '2026-01-14T09:00:00.000Z',
    endedAt: '2026-01-14T17:30:00.000Z',
  }, {
    async create() {
      persisted = true;
      throw new Error('An unauthorized employee must not persist a shift');
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(persisted, false);
});

test('a shift ending before it starts is rejected before persistence', async () => {

  let persisted = false;
  const result = await recordWorkedShift({
    organizationId: 'organization-a' as ExecutionContext['organizationId'],
    principal: {
      id: 'employee-a' as ExecutionContext['principal']['id'],
      kind: 'user',
      permissions: ['timekeeping.shift.record'],
    },
    now: new Date('2026-01-15T00:00:00.000Z'),
  }, {
    startedAt: '2026-01-14T17:30:00.000Z',
    endedAt: '2026-01-14T09:00:00.000Z',
  }, {
    async create() {
      persisted = true;
      throw new Error('An invalid shift must not be persisted');
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
  assert.equal(persisted, false);
});
