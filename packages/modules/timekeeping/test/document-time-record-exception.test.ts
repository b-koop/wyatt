import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import { documentTimeRecordException } from '../src/application/document-time-record-exception.js';

const context: ExecutionContext = {
  organizationId: 'organization-a' as ExecutionContext['organizationId'],
  principal: {
    id: 'administrator-a' as ExecutionContext['principal']['id'],
    kind: 'user',
    permissions: ['timekeeping.exception.document'],
  },
  now: new Date('2026-01-15T00:00:00.000Z'),
};
const exception = {
  scheduleShiftId: '00000000-0000-4000-8000-000000000001',
  issue: 'missing_clock_out',
  description: 'No clock-out was recorded for the scheduled shift.',
  nextAction: 'correction',
};

function repository() {
  let writes = 0;
  return {
    get writes() {
      return writes;
    },
    async create() {
      writes += 1;
      throw new Error('An invalid or unauthorized issue must not be documented');
    },
  };
}

test('a person without timekeeping exception-document permission cannot record an issue note', async () => {
  const notes = repository();
  const result = await documentTimeRecordException({
    ...context,
    principal: { ...context.principal, permissions: [] },
  }, exception, notes);

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(notes.writes, 0);
});

test('a missing explanation or unsupported next action cannot be recorded as an exception note', async () => {
  const notes = repository();
  for (const input of [
    { ...exception, description: '   ' },
    { ...exception, nextAction: 'approve' },
  ]) {
    const result = await documentTimeRecordException(context, input, notes);
    assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
  }
  assert.equal(notes.writes, 0);
});

test('an exception note cannot be recorded with an invalid scheduled-shift identifier', async () => {
  const notes = repository();
  const result = await documentTimeRecordException(context, {
    ...exception,
    scheduleShiftId: 'not-a-uuid',
  }, notes);

  assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
  assert.equal(notes.writes, 0);
});

test('an exception note cannot claim an unsupported time-record issue', async () => {
  const notes = repository();
  const result = await documentTimeRecordException(context, {
    ...exception,
    issue: 'duplicate_punch',
  }, notes);

  assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
  assert.equal(notes.writes, 0);
});
