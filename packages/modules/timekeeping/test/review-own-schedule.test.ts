import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import { getOwnSchedule } from '../src/application/get-own-schedule.js';

const context: ExecutionContext = {
  organizationId: 'organization-a' as ExecutionContext['organizationId'],
  principal: {
    id: 'employee-a' as ExecutionContext['principal']['id'],
    kind: 'user',
    permissions: ['timekeeping.schedule.read.own'],
  },
  now: new Date('2026-01-15T00:00:00.000Z'),
};
const repository = {
  async findAssignedShifts() {
    throw new Error('A denied or invalid schedule query must not read schedule records');
  },
};

test('an employee without own-schedule permission cannot read published shifts', async () => {
  const result = await getOwnSchedule({
    ...context,
    principal: { ...context.principal, permissions: [] },
  }, {
    startDate: '2026-01-14',
    endDate: '2026-01-15',
  }, repository);

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
});

test('an employee cannot review a schedule for an invalid or reversed date range', async () => {
  for (const range of [
    { startDate: '2026-02-30', endDate: '2026-03-02' },
    { startDate: '2026-01-15', endDate: '2026-01-14' },
  ]) {
    const result = await getOwnSchedule(context, range, repository);
    assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
  }
});
