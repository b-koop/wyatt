import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import {
  reviewEmployeeRecordRetention,
  type EmployeeRetentionReviewRepository,
} from '../src/application/employee-retention-review.js';
import type { EmployeeRetentionReviewInput } from '../src/index.js';

const context: ExecutionContext = {
  organizationId: 'organization-a' as ExecutionContext['organizationId'],
  principal: {
    id: 'administrator-a' as ExecutionContext['principal']['id'],
    kind: 'user',
    permissions: [],
  },
  now: new Date('2026-01-01T00:00:00.000Z'),
};

const review: EmployeeRetentionReviewInput = {
  profileId: 'profile-a',
  reviewDate: '2026-01-01',
  retentionBasis: 'Organization policy HR-7, supplied by the records owner',
  reviewOutcome: 'Retain; this review does not authorize deletion',
};

const repository: EmployeeRetentionReviewRepository = {
  async recordReview() {
    throw new Error('Unauthorized retention review reached the repository');
  },
};

test('does not record a workforce retention review without records-owner permission', async () => {
  const result = await reviewEmployeeRecordRetention(context, review, repository);

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
});
