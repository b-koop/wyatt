import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { LearningCompletion, RecordOwnLearningCompletionInput } from '../src/contracts.js';
import type { LearningCompletionRepository } from '../src/application/ports.js';
import { recordOwnLearningCompletion } from '../src/application/record-own-learning-completion.js';

const context: ExecutionContext = {
  organizationId: 'organization-a' as ExecutionContext['organizationId'],
  principal: {
    id: 'worker-a' as ExecutionContext['principal']['id'],
    kind: 'user',
    permissions: ['talent.learning.completion.record.own'],
  },
  now: new Date('2026-02-06T00:00:00.000Z'),
};

const completion: RecordOwnLearningCompletionInput = {
  learningReference: 'safety-orientation',
  completionDate: '2026-02-05',
};

test('a worker sees a completed learning status with the supplied completion date', async () => {
  let saved: LearningCompletion | undefined;
  const repository: LearningCompletionRepository = {
    async create(organizationId, learnerPrincipalId, input, recordedAt) {
      saved = {
        id: '00000000-0000-4000-8000-000000000001',
        organizationId,
        learnerPrincipalId,
        ...input,
        status: 'completed',
        recordedAt,
      };
      return saved;
    },
  };

  const result = await recordOwnLearningCompletion(context, completion, repository);

  assert.deepEqual(result, { ok: true, value: saved });
  assert.equal(saved?.learningReference, completion.learningReference);
  assert.equal(saved?.completionDate, completion.completionDate);
  assert.equal(saved?.status, 'completed');
  assert.equal(saved?.learnerPrincipalId, context.principal.id);
  assert.equal(saved?.recordedAt.toISOString(), context.now.toISOString());
});

test('a worker without self-completion authority cannot record learning completion', async () => {
  let recorded = false;
  const result = await recordOwnLearningCompletion({
    ...context,
    principal: { ...context.principal, permissions: [] },
  }, completion, {
    async create() {
      recorded = true;
      throw new Error('A worker without self-completion authority must not record learning completion');
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(recorded, false);
});

test('a client identity cannot record a worker learning completion', async () => {
  let recorded = false;
  const result = await recordOwnLearningCompletion({
    ...context,
    principal: {
      id: 'client-a' as ExecutionContext['principal']['id'],
      kind: 'client',
      permissions: ['talent.learning.completion.record.own'],
    },
  }, completion, {
    async create() {
      recorded = true;
      throw new Error('A client identity must not record worker learning completion');
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(recorded, false);
});

test('a learning completion with an invalid date is rejected before persistence', async () => {
  let recorded = false;
  const result = await recordOwnLearningCompletion(context, { ...completion, completionDate: '2026-02-30' }, {
    async create() {
      recorded = true;
      throw new Error('An invalid completion date must not be recorded');
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
  assert.equal(recorded, false);
});
