import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext, OrganizationId, PrincipalId } from '@wyatt/kernel';
import { assignAccommodationCoordinator, getAccommodationRequest, getAccommodationResponseForCandidate, respondToAccommodationRequest, submitAccommodationRequest } from '../src/application/accommodation.js';
import type {
  AccommodationAssignment,
  AccommodationAssignmentInput,
  AccommodationRequest,
  AccommodationRequestInput,
  AccommodationResponse,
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
const responseMessage = 'Please arrive 15 minutes early; an accessible format will be ready.';
const otherCandidateId = '00000000-0000-4000-8000-000000000008' as PrincipalId;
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
const response: AccommodationResponse = {
  requestId,
  message: responseMessage,
  coordinatorPrincipalId: coordinatorId,
  respondedAt: new Date('2026-02-01T12:00:00.000Z'),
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
  response?: typeof response;
} {
  return {
    assignmentReads: 0,
    reads: 0,
    response: undefined,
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
    async respondToRequest() {
      this.response = response;
      return response;
    },
    async getResponseForCandidate(orgId, id, requesterPrincipalId) {
      return orgId === organizationId && id === requestId && requesterPrincipalId === candidateId
        ? response
        : undefined;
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

test('the assigned coordinator authors an arrangement response that only its requesting candidate can read', async () => {
  const repository = createRepository();
  repository.request = request;

  assert.equal(typeof getAccommodationResponseForCandidate, 'function', 'candidate response operation is available');
  const anotherCoordinator = await respondToAccommodationRequest(
    context('00000000-0000-4000-8000-000000000010', ['recruiting.accommodation.coordinate']),
    { requestId, message: responseMessage },
    repository,
  );
  assert.deepEqual(anotherCoordinator, { ok: false, error: { code: 'forbidden' } });

  const authored = await respondToAccommodationRequest(
    context(coordinatorId, ['recruiting.accommodation.coordinate']),
    { requestId, message: responseMessage },
    repository,
  );
  assert.deepEqual(authored, { ok: true, value: response });

  const received = await getAccommodationResponseForCandidate!(
    context(candidateId, ['recruiting.accommodation.request']),
    { requestId },
    repository,
  );
  assert.deepEqual(received, { ok: true, value: response });

  const privateToRequester = await getAccommodationResponseForCandidate!(
    context(otherCandidateId, ['recruiting.accommodation.request']),
    { requestId },
    repository,
  );
  assert.deepEqual(privateToRequester, { ok: false, error: { code: 'not_found' } });
});

test('a coordinator cannot respond when an accommodation request has no identified requester', async () => {
  const repository = createRepository();
  const { requesterPrincipalId: _requesterPrincipalId, ...requestWithoutRequester } = request;
  repository.request = requestWithoutRequester;

  const result = await respondToAccommodationRequest(
    context(coordinatorId, ['recruiting.accommodation.coordinate']),
    { requestId, message: responseMessage },
    repository,
  );

  assert.deepEqual(result, { ok: false, error: { code: 'conflict' } });
  assert.equal(repository.response, undefined);
});

test('a person without accommodation-assignment authority cannot assign a coordinator', async () => {
  const repository = createRepository();
  const result = await assignAccommodationCoordinator(context(recruiterId, ['recruiting.shortlist.record']), assignmentInput, repository);

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(repository.assignment, undefined);
});
