import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext, OrganizationId, PrincipalId } from '@wyatt/kernel';
import { getAccommodationRequest, submitAccommodationRequest } from '../src/application/accommodation.js';
import type { AccommodationRequest, AccommodationRequestInput, AccommodationRepository } from '../src/application/accommodation-ports.js';

const organizationId = '00000000-0000-4000-8000-000000000001' as OrganizationId;
const vacancyId = '00000000-0000-4000-8000-000000000002';
const applicationId = '00000000-0000-4000-8000-000000000003';
const coordinatorId = '00000000-0000-4000-8000-000000000004' as PrincipalId;
const requestId = '00000000-0000-4000-8000-000000000005';
const requestedAdjustment = 'Use a screen-reader-compatible assessment format';
const selectionLogistics = 'Provide the accessible format before the assessment';
const input: AccommodationRequestInput = { vacancyId, applicationId, requestedAdjustment, selectionLogistics };
const request: AccommodationRequest = {
  ...input,
  id: requestId,
  organizationId,
  coordinatorPrincipalId: coordinatorId,
  receivedAt: new Date('2026-02-01T12:00:00.000Z'),
};

function context(principalId: string, permissions: readonly string[]): ExecutionContext {
  return {
    organizationId,
    principal: { id: principalId as PrincipalId, kind: 'user', permissions },
    now: new Date('2026-02-01T12:00:00.000Z'),
  };
}

function createRepository(): AccommodationRepository & { request?: AccommodationRequest; reads: number } {
  return {
    reads: 0,
    async hasVacancy(orgId, id) { return orgId === organizationId && id === vacancyId; },
    async submitRequest(orgId, assignedCoordinatorId, submitted, receivedAt) {
      this.request = { ...submitted, id: requestId, organizationId: orgId, coordinatorPrincipalId: assignedCoordinatorId, receivedAt };
      return this.request;
    },
    async getRequest(orgId, id) {
      this.reads += 1;
      return orgId === organizationId && id === requestId ? this.request : undefined;
    },
  };
}

test('an assigned accommodation coordinator can review only their candidate adjustment request', async () => {
  const repository = createRepository();
  const received = await submitAccommodationRequest(context(coordinatorId, ['recruiting.accommodation.coordinate']), input, repository);
  assert.equal(received.ok, true);
  if (!received.ok) return;

  const reviewed = await getAccommodationRequest(context(coordinatorId, ['recruiting.accommodation.coordinate']), { requestId }, repository);
  assert.deepEqual(reviewed, { ok: true, value: request });
});

test('a recruiter cannot read an accommodation request using selection authority', async () => {
  const repository = createRepository();
  repository.request = request;
  const result = await getAccommodationRequest(context('00000000-0000-4000-8000-000000000006', ['recruiting.shortlist.record']), { requestId }, repository);

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(repository.reads, 0);
});

test('a different accommodation coordinator cannot read a request assigned to someone else', async () => {
  const repository = createRepository();
  repository.request = request;
  const result = await getAccommodationRequest(context('00000000-0000-4000-8000-000000000006', ['recruiting.accommodation.coordinate']), { requestId }, repository);

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
});

test('an accommodation request cannot be recorded for a vacancy outside the organization', async () => {
  const repository = createRepository();
  const result = await submitAccommodationRequest(context(coordinatorId, ['recruiting.accommodation.coordinate']), { ...input, vacancyId: '00000000-0000-4000-8000-000000000007' }, repository);

  assert.deepEqual(result, { ok: false, error: { code: 'not_found' } });
  assert.equal(repository.request, undefined);
});
