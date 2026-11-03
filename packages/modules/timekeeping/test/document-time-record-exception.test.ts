import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { TimeRecordExceptionNote } from '../src/contracts.js';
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
    issue: 'unrecognized_issue',
  }, notes);

  assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
  assert.equal(notes.writes, 0);
});

test('a duplicate-punch note requires two distinct valid worked-shift identifiers', async () => {
  const notes = repository();
  const firstId = '00000000-0000-4000-8000-000000000010';
  for (const workedShiftIds of [
    [firstId, firstId],
    [firstId, 'not-a-uuid'],
    [firstId],
  ]) {
    const result = await documentTimeRecordException(context, {
      issue: 'duplicate_punch',
      workedShiftIds,
      description: 'The same worked time was submitted twice.',
      nextAction: 'review',
    }, notes);
    assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
  }
  assert.equal(notes.writes, 0);
});

test('an administrator can record a note for two identified duplicate-punch records', async () => {
  const workedShiftIds = [
    '00000000-0000-4000-8000-000000000010',
    '00000000-0000-4000-8000-000000000011',
  ] as const;
  const note: TimeRecordExceptionNote = {
    id: '00000000-0000-4000-8000-000000000012',
    issue: 'duplicate_punch',
    workedShiftIds,
    employeePrincipalId: 'employee-a' as ExecutionContext['principal']['id'],
    description: 'The same worked time was submitted twice.',
    nextAction: 'review',
    recordedByPrincipalId: context.principal.id,
    recordedAt: context.now,
  };
  const documenter = {
    async create() {
      return { kind: 'created' as const, note };
    },
  };

  const result = await documentTimeRecordException(context, {
    issue: 'duplicate_punch',
    workedShiftIds,
    description: note.description,
    nextAction: 'review',
  }, documenter);

  assert.deepEqual(result, { ok: true, value: note });
});
