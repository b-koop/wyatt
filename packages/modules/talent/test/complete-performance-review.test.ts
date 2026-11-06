import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { PerformanceReview, CompletePerformanceReviewInput } from '../src/contracts.js';
import type { PerformanceReviewRepository } from '../src/application/ports.js';
import { completePerformanceReview } from '../src/application/complete-performance-review.js';

const context: ExecutionContext = {
  organizationId: 'organization-a' as ExecutionContext['organizationId'],
  principal: {
    id: 'manager-a' as ExecutionContext['principal']['id'],
    kind: 'user',
    permissions: ['talent.performance.review.complete'],
  },
  now: new Date('2026-02-06T00:00:00.000Z'),
};

const input: CompletePerformanceReviewInput = {
  workerPrincipalId: 'worker-a' as ExecutionContext['principal']['id'],
  objectiveReference: 'objective-1',
  reviewReference: 'review-2026-annual-1',
  feedbackDate: '2026-02-06',
  evidence: 'Ten complete handoffs are recorded before the review date.',
  outcome: 'The agreed handoff-quality objective was met.',
  agreedNextSteps: 'Continue the handoff practice and review progress next quarter.',
};

const review: PerformanceReview = {
  id: 'review-1',
  organizationId: context.organizationId,
  managerPrincipalId: context.principal.id,
  workerPrincipalId: input.workerPrincipalId,
  objectiveReference: input.objectiveReference,
  reviewReference: input.reviewReference,
  objective: {
    objective: 'Improve role-specific handoff quality',
    successMeasure: 'Record 10 complete handoffs by the review date',
    reviewDate: '2026-09-30',
  },
  feedbackDate: input.feedbackDate,
  evidence: input.evidence,
  outcome: input.outcome,
  workerComments: [{
    disputedStatement: 'The project report was submitted after the review date.',
    response: 'The project record shows the report was submitted on the review date.',
  }],
  agreedNextSteps: input.agreedNextSteps,
  recordedAt: context.now,
};

test('a manager completes a review with the agreed objective, dated evidence, worker comments, and next steps', async () => {
  const repository: PerformanceReviewRepository = {
    async create(organizationId, managerPrincipalId, value, recordedAt) {
      return {
        ...review,
        organizationId,
        managerPrincipalId,
        workerPrincipalId: value.workerPrincipalId,
        recordedAt,
      };
    },
  };

  const result = await completePerformanceReview(context, input, repository);

  assert.deepEqual(result, { ok: true, value: review });
});

test('a principal without review authority cannot complete a worker performance review', async () => {
  let persisted = false;
  const repository: PerformanceReviewRepository = {
    async create() {
      persisted = true;
      return review;
    },
  };
  const unauthorizedContext = {
    ...context,
    principal: { ...context.principal, permissions: [] },
  } as ExecutionContext;

  const result = await completePerformanceReview(unauthorizedContext, input, repository);

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(persisted, false);
});

test('a client identity cannot complete a worker performance review', async () => {
  let persisted = false;
  const repository: PerformanceReviewRepository = {
    async create() {
      persisted = true;
      return review;
    },
  };
  const clientContext = {
    ...context,
    principal: { ...context.principal, kind: 'client' as const },
  } as ExecutionContext;

  const result = await completePerformanceReview(clientContext, input, repository);

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(persisted, false);
});

test('a review with invalid feedback date or blank outcome is rejected before persistence', async () => {
  let persisted = false;
  const repository: PerformanceReviewRepository = {
    async create() {
      persisted = true;
      return review;
    },
  };
  const invalidInputs = [
    { ...input, feedbackDate: '2026-02-30' },
    { ...input, outcome: '  ' },
    { ...input, agreedNextSteps: '\u0000' },
  ];

  for (const invalidInput of invalidInputs) {
    const result = await completePerformanceReview(context, invalidInput, repository);
    assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
  }
  assert.equal(persisted, false);
});

test('a review cannot be completed without an existing objective and worker response', async () => {
  const repository: PerformanceReviewRepository = {
    async create() {
      return undefined;
    },
  };

  const result = await completePerformanceReview(context, input, repository);

  assert.deepEqual(result, { ok: false, error: { code: 'not_found' } });
});
