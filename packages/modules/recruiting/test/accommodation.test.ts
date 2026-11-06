import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext, OrganizationId, PrincipalId } from '@wyatt/kernel';
import { assignAccommodationCoordinator, getAccommodationRequest, submitAccommodationRequest } from '../src/application/accommodation.js';
import type {
  AccommodationAssignment,
  AccommodationAssignmentInput,
  AccommodationRequest,
  AccommodationRequestInput,
  AccommodationRepository,
} from '../src/application/accommodation-ports.js';

const organizationId = '00000000-0000-4000-8000-000000000001' as OrganizationId;
const vacancyId = '00000000-0000-4000-8000-000000000002';
const applicationId = '00000000-0000-4000-8000-000000000003';
const coordinatorId = '00000000-0000-4000-8000-000000000004' as PrincipalId;
const requestId = '00000000-0000-4000-8000-000000000005';
const recruiterId = '00000000-0000-4000-8000-000000000006' as PrincipalId;
const candidateId = '00000000-0000-4000-8000-000000000007' as PrincipalId;
const requestedAdjustment = 'Use a screen-reader-compatible assessment format';
const selectionLogistics = 'Provide the accessible format before the assessment';
const assignmentInput: AccommodationAssignmentInput = {
  vacancyId,
  applicationId,
  candidatePrincipalId: candidateId,
  coordinatorPrincipalId: coordinatorId,
};
const requestInput: AccommodationRequestInput = { vacancyId, applicationId, requestedAdjustment, selectionLogistics };
const assignment: AccommodationAssignment = {
  ...assignmentInput,
  organizationId,
  assignedByPrincipalId: recruiterId,
  assignedAt: new Date('2026-02-01T12:00:00.000Z'),
};
const request: AccommodationRequest = {
  ...requestInput,
  id: requestId,
  organizationId,
  requesterPrincipalId: candidateId,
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

function createRepository(): AccommodationRepository & {
  assignment?: AccommodationAssignment;
  request?: AccommodationRequest;
  assignmentReads: number;
  reads: number;
} {
  return {
    assignmentReads: 0,
    reads: 0,
    async hasVacancy(orgId, id) { return orgId === organizationId && id === vacancyId; },
    async assignCoordinator(orgId, assignedByPrincipalId, input, assignedAt) {
      this.assignment = { ...input, organizationId: orgId, assignedByPrincipalId, assignedAt };
      return this.assignment;
    },
    async getAssignmentForCandidate(orgId, assignedApplicationId, candidatePrincipalId) {
      this.assignmentReads += 1;
      return orgId === organizationId
        && assignedApplicationId === applicationId
        && candidatePrincipalId === candidateId
        ? this.assignment
        : undefined;
    },
    async submitRequest(orgId, requesterPrincipalId, assigned, submitted, receivedAt) {
      const submittedRequest: AccommodationRequest = {
        ...submitted,
        id: requestId,
        organizationId: orgId,
        requesterPrincipalId,
        coordinatorPrincipalId: assigned.coordinatorPrincipalId as PrincipalId,
        receivedAt,
      };
      this.request = submittedRequest;
      return submittedRequest;
    },
    async getRequest(orgId, id) {
      this.reads += 1;
      return orgId === organizationId && id === requestId ? this.request : undefined;
    },
  };
}

test('a candidate sends their adjustment request to the coordinator assigned to their application', async () => {
  const repository = createRepository();
  const assigned = await assignAccommodationCoordinator(
    context(recruiterId, ['recruiting.accommodation.assign']),
    assignmentInput,
    repository,
  );
  assert.deepEqual(assigned, { ok: true, value: assignment });

  const submitted = await submitAccommodationRequest(
    context(candidateId, ['recruiting.accommodation.request']),
    requestInput,
    repository,
  );
  assert.deepEqual(submitted, { ok: true, value: request });

  const reviewed = await getAccommodationRequest(context(coordinatorId, ['recruiting.accommodation.coordinate']), { requestId }, repository);
  assert.deepEqual(reviewed, { ok: true, value: request });
});

test('a candidate cannot send an adjustment request for another candidate application', async () => {
  const repository = createRepository();
  repository.assignment = assignment;
  const result = await submitAccommodationRequest(
    context('00000000-0000-4000-8000-000000000008', ['recruiting.accommodation.request']),
    requestInput,
    repository,
  );

  assert.deepEqual(result, { ok: false, error: { code: 'not_found' } });
  assert.equal(repository.assignmentReads, 1);
  assert.equal(repository.request, undefined);
});
test('a candidate cannot submit an adjustment request when the assigned application belongs to another principal', async () => {
  const repository = createRepository();
  repository.assignment = assignment;
  repository.getAssignmentForCandidate = async () => assignment;
  const result = await submitAccommodationRequest(
    context('00000000-0000-4000-8000-000000000008', ['recruiting.accommodation.request']),
    requestInput,
    repository,
  );

  assert.deepEqual(result, { ok: false, error: { code: 'not_found' } });
  assert.equal(repository.request, undefined);
});

test('a recruiter cannot read an accommodation request using selection authority', async () => {
  const repository = createRepository();
  repository.request = request;
  const result = await getAccommodationRequest(
    context('00000000-0000-4000-8000-000000000009', ['recruiting.shortlist.record']),
    { requestId },
    repository,
  );

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(repository.reads, 0);
});

test('a different accommodation coordinator cannot read a request assigned to someone else', async () => {
  const repository = createRepository();
  repository.request = request;
  const result = await getAccommodationRequest(
    context('00000000-0000-4000-8000-000000000010', ['recruiting.accommodation.coordinate']),
    { requestId },
    repository,
  );

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
});

test('a person without accommodation-assignment authority cannot assign a coordinator', async () => {
  const repository = createRepository();
  const result = await assignAccommodationCoordinator(context(recruiterId, ['recruiting.shortlist.record']), assignmentInput, repository);

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(repository.assignment, undefined);
});
