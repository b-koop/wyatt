import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  PerformanceReviewResponse,
  RecordOwnPerformanceReviewResponseInput,
} from '../src/contracts.js';
import type { PerformanceReviewResponseRepository } from '../src/application/ports.js';
import { recordOwnPerformanceReviewResponse } from '../src/application/record-own-performance-review-response.js';

const context: ExecutionContext = {
  organizationId: 'organization-a' as ExecutionContext['organizationId'],
  principal: {
    id: 'worker-a' as ExecutionContext['principal']['id'],
    kind: 'user',
    permissions: ['talent.review.response.record.own'],
  },
  now: new Date('2026-02-06T00:00:00.000Z'),
};

const response: RecordOwnPerformanceReviewResponseInput = {
  reviewReference: 'review-2026-annual-1',
  disputedStatement: 'The project report was submitted after the review date.',
  response: 'The project record shows the report was submitted on the review date.',
};

test("a worker sees their response alongside the disputed review statement", async () => {
  let saved: PerformanceReviewResponse | undefined;
  const repository: PerformanceReviewResponseRepository = {
    async create(organizationId, workerPrincipalId, input, recordedAt) {
      saved = {
        id: 'response-1',
        organizationId,
        workerPrincipalId,
        ...input,
        recordedAt,
      };
      return saved;
    },
  };

  const result = await recordOwnPerformanceReviewResponse(context, response, repository);

  assert.deepEqual(result, { ok: true, value: saved });
  assert.deepEqual(saved, {
    id: 'response-1',
    organizationId: context.organizationId,
    workerPrincipalId: context.principal.id,
    ...response,
    recordedAt: context.now,
  });
});

test('a worker without response-recording authority cannot record a review response', async () => {
  let persisted = false;
  const repository: PerformanceReviewResponseRepository = {
    async create() {
      persisted = true;
      throw new Error('A denied response must not be persisted');
    },
  };
  const unauthorizedContext = {
    ...context,
    principal: { ...context.principal, permissions: [] },
  } as ExecutionContext;

  const result = await recordOwnPerformanceReviewResponse(unauthorizedContext, response, repository);

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(persisted, false);
});

test('a non-user identity cannot record a worker review response', async () => {
  let persisted = false;
  const repository: PerformanceReviewResponseRepository = {
    async create() {
      persisted = true;
      throw new Error('A non-user response must not be persisted');
    },
  };
  const clientContext = {
    ...context,
    principal: { ...context.principal, kind: 'client' as const },
  } as ExecutionContext;

  const result = await recordOwnPerformanceReviewResponse(clientContext, response, repository);

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(persisted, false);
});

test('a response with a blank review reference, disputed statement, or worker response is rejected', async () => {
  let persisted = false;
  const repository: PerformanceReviewResponseRepository = {
    async create() {
      persisted = true;
      throw new Error('Invalid review responses must not be persisted');
    },
  };
  const invalidInputs = [
    { ...response, reviewReference: '  ' },
    { ...response, disputedStatement: '' },
    { ...response, response: '\u0000' },
  ];

  for (const input of invalidInputs) {
    const result = await recordOwnPerformanceReviewResponse(context, input, repository);
    assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
  }
  assert.equal(persisted, false);
});
