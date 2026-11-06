import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import { publishSchedule } from '../src/application/publish-schedule.js';

const context: ExecutionContext = {
  organizationId: 'organization-a' as ExecutionContext['organizationId'],
  principal: {
    id: 'administrator-a' as ExecutionContext['principal']['id'],
    kind: 'user',
    permissions: ['timekeeping.schedule.publish'],
  },
  now: new Date('2026-01-10T00:00:00.000Z'),
};
const schedule = {
  shifts: [{
    employeePrincipalId: 'employee-a' as ExecutionContext['principal']['id'],
    label: 'Opening shift',
    startsAtLocalTime: '09:00',
    endsAtLocalTime: '17:00',
    effectiveFrom: '2026-01-12',
    effectiveThrough: '2026-01-16',
  }],
};
const repository = {
  async publish() {
    throw new Error('A denied or invalid schedule must not be published');
  },
};

test('a person without schedule-publish permission cannot publish reviewed shifts', async () => {
  const result = await publishSchedule({
    ...context,
    principal: { ...context.principal, permissions: [] },
  }, schedule, repository);

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
});

test('a reviewed schedule with an invalid shift date or local time cannot be published', async () => {
  for (const input of [
    { shifts: [{ ...schedule.shifts[0], effectiveFrom: '2026-02-30' }] },
    { shifts: [{ ...schedule.shifts[0], startsAtLocalTime: '25:00' }] },
    { shifts: [{ ...schedule.shifts[0], effectiveFrom: '2026-01-17' }] },
    { shifts: [] },
  ]) {
    const result = await publishSchedule(context, input, repository);
    assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
  }
});
