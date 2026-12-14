import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import {
  assignContractorDocumentReview,
  getOwnContractorDocumentReview,
  listOwnContractorDocumentReviews,
  type ContractorDocumentReview,
  type ContractorDocumentReviewRepository,
} from '../src/application/contractor-engagement-document-review.ts';

const organizationId = randomUUID() as ExecutionContext['organizationId'];
const contractorId = 'contractor-a' as ExecutionContext['principal']['id'];
const otherId = 'contractor-b' as ExecutionContext['principal']['id'];
const onboardingId = randomUUID();
const reviewId = randomUUID();
const engagementId = randomUUID();
const documentId = randomUUID();
const now = new Date('2026-11-04T12:00:00.000Z');
const contractor: ExecutionContext = { organizationId, principal: { id: contractorId, kind: 'user', permissions: [] }, now };
const other: ExecutionContext = { ...contractor, principal: { id: otherId, kind: 'user', permissions: [] } };
const administrator: ExecutionContext = { ...contractor, principal: { id: 'admin' as ExecutionContext['principal']['id'], kind: 'user', permissions: ['onboarding.contractor.document_review.assign'] } };

function makeReview(id = reviewId, principalId = contractorId): ContractorDocumentReview {
  return { id, onboardingId, engagementId, contractorPrincipalId: principalId, documentIds: [documentId], instructions: 'Review the assigned engagement documents.', status: 'outstanding' };
}

class MemoryRepository implements ContractorDocumentReviewRepository {
  records = [makeReview()];
  async assign(_context: ExecutionContext, input: Parameters<ContractorDocumentReviewRepository['assign']>[1]) {
    const review = { ...input, id: reviewId, contractorPrincipalId: contractorId, status: 'outstanding' as const };
    this.records.push(review);
    return review;
  }
  async listOwn(context: ExecutionContext) { return this.records.filter((record) => record.contractorPrincipalId === context.principal.id); }
  async findOwn(context: ExecutionContext, id: string) { return this.records.find((record) => record.id === id && record.contractorPrincipalId === context.principal.id); }
}

test('only a permitted administrator can assign a linked contractor document review', async () => {
  const repository = new MemoryRepository();
  const input = { onboardingId, engagementId, documentIds: [documentId], instructions: 'Review the assigned engagement documents.' };
  assert.deepEqual(await assignContractorDocumentReview(contractor, input, repository), { ok: false, error: { code: 'forbidden' } });
  assert.equal(repository.records.length, 1);
  const assigned = await assignContractorDocumentReview(administrator, input, repository);
  assert.equal(assigned.ok, true);
  if (assigned.ok) assert.deepEqual(assigned.value, { ...input, id: reviewId, contractorPrincipalId: contractorId, status: 'outstanding' });
});

test('own list and detail are scoped to the signed-in contractor and viewing leaves review outstanding', async () => {
  const repository = new MemoryRepository();
  repository.records.push(makeReview(randomUUID(), otherId));
  const list = await listOwnContractorDocumentReviews(contractor, repository);
  assert.equal(list.ok, true);
  if (list.ok) assert.deepEqual(list.value.map(({ id }) => id), [reviewId]);
  assert.deepEqual(await getOwnContractorDocumentReview(contractor, { reviewId }, repository), { ok: true, value: makeReview() });
  assert.deepEqual(await getOwnContractorDocumentReview(other, { reviewId }, repository), { ok: false, error: { code: 'not_found' } });
  assert.equal(repository.records[0]?.status, 'outstanding');
});
