import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  PerformanceRecordCorrection,
  RecordPerformanceRecordCorrectionInput,
} from '../src/contracts.js';
import type { PerformanceRecordCorrectionRepository } from '../src/application/ports.js';
import { recordPerformanceRecordCorrection } from '../src/application/record-performance-record-correction.js';

const context: ExecutionContext = {
  organizationId: 'organization-a' as ExecutionContext['organizationId'],
  principal: {
    id: 'administrator-a' as ExecutionContext['principal']['id'],
    kind: 'user',
    permissions: ['talent.performance.record.correct'],
  },
  now: new Date('2026-02-06T00:00:00.000Z'),
};

const correction: RecordPerformanceRecordCorrectionInput = {
  recordReference: 'review-2026-annual-1/project-report-date',
  disputedStatement: 'The project report was submitted after the review date.',
  correctedStatement: 'The project report was submitted on the review date.',
};

test('an administrator corrects a challenged fact and preserves the before-and-after history', async () => {
  let saved: PerformanceRecordCorrection | undefined;
  const repository: PerformanceRecordCorrectionRepository = {
    async create(organizationId, administratorPrincipalId, input, recordedAt) {
      saved = {
        id: 'correction-1',
        organizationId,
        recordReference: input.recordReference,
        currentStatement: input.correctedStatement,
        correctionHistory: [{
          previousStatement: input.disputedStatement,
          correctedStatement: input.correctedStatement,
          correctedByPrincipalId: administratorPrincipalId,
          correctedAt: recordedAt,
        }],
      };
      return saved;
    },
  };

  const result = await recordPerformanceRecordCorrection(context, correction, repository);

  assert.deepEqual(result, { ok: true, value: saved });
  assert.deepEqual(saved, {
    id: 'correction-1',
    organizationId: context.organizationId,
    recordReference: correction.recordReference,
    currentStatement: correction.correctedStatement,
    correctionHistory: [{
      previousStatement: correction.disputedStatement,
      correctedStatement: correction.correctedStatement,
      correctedByPrincipalId: context.principal.id,
      correctedAt: context.now,
    }],
  });
});

test('a principal without correction authority cannot change a disputed performance fact', async () => {
  let persisted = false;
  const repository: PerformanceRecordCorrectionRepository = {
    async create() {
      persisted = true;
      throw new Error('An unauthorized correction must not be persisted');
    },
  };
  const unauthorizedContext = {
    ...context,
    principal: { ...context.principal, permissions: [] },
  } as ExecutionContext;

  const result = await recordPerformanceRecordCorrection(unauthorizedContext, correction, repository);

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(persisted, false);
});

test('a client identity cannot correct a performance fact as an administrator', async () => {
  let persisted = false;
  const repository: PerformanceRecordCorrectionRepository = {
    async create() {
      persisted = true;
      throw new Error('A client identity must not correct a worker performance record');
    },
  };
  const clientContext = {
    ...context,
    principal: { ...context.principal, kind: 'client' as const },
  } as ExecutionContext;

  const result = await recordPerformanceRecordCorrection(clientContext, correction, repository);

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(persisted, false);
});

test('a correction with a blank record reference or statement is rejected before persistence', async () => {
  let persisted = false;
  const repository: PerformanceRecordCorrectionRepository = {
    async create() {
      persisted = true;
      throw new Error('An invalid correction must not be persisted');
    },
  };
  const invalidCorrections = [
    { ...correction, recordReference: '  ' },
    { ...correction, disputedStatement: '' },
    { ...correction, correctedStatement: '\u0000' },
  ];

  for (const input of invalidCorrections) {
    const result = await recordPerformanceRecordCorrection(context, input, repository);
    assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
  }
  assert.equal(persisted, false);
});
