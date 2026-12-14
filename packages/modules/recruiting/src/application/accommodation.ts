import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type {
  AccommodationAssignment,
  AccommodationAssignmentInput,
  AccommodationRequest,
  AccommodationRequestInput,
  AccommodationRepository,
  AccommodationResponse,
} from './accommodation-ports.js';

export async function assignAccommodationCoordinator(
  context: ExecutionContext,
  input: unknown,
  repository: AccommodationRepository,
): Promise<Result<AccommodationAssignment>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('recruiting.accommodation.assign')) {
    return err({ code: 'forbidden' });
  }
  if (!isAccommodationAssignmentInput(input)) return err({ code: 'invalid_input' });
  if (!await repository.hasVacancy(context.organizationId, input.vacancyId)) return err({ code: 'not_found' });
  return ok(await repository.assignCoordinator(context.organizationId, context.principal.id, input, context.now));
}

export async function submitAccommodationRequest(
  context: ExecutionContext,
  input: unknown,
  repository: AccommodationRepository,
): Promise<Result<AccommodationRequest>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('recruiting.accommodation.request')) {
    return err({ code: 'forbidden' });
  }
  if (!isAccommodationRequestInput(input)) return err({ code: 'invalid_input' });
  const assignment = await repository.getAssignmentForCandidate(context.organizationId, input.applicationId, context.principal.id);
  if (!assignment || assignment.vacancyId !== input.vacancyId || assignment.candidatePrincipalId !== context.principal.id) {
    return err({ code: 'not_found' });
  }
  return ok(await repository.submitRequest(context.organizationId, context.principal.id, assignment, input, context.now));
}

export async function getAccommodationRequest(
  context: ExecutionContext,
  input: unknown,
  repository: AccommodationRepository,
): Promise<Result<AccommodationRequest>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('recruiting.accommodation.coordinate')) {
    return err({ code: 'forbidden' });
  }
  if (!isRequestIdInput(input)) return err({ code: 'invalid_input' });
  const request = await repository.getRequest(context.organizationId, input.requestId);
  if (!request) return err({ code: 'not_found' });
  if (request.coordinatorPrincipalId !== context.principal.id) return err({ code: 'forbidden' });
  return ok(request);
}

export async function respondToAccommodationRequest(
  context: ExecutionContext,
  input: unknown,
  repository: AccommodationRepository,
): Promise<Result<AccommodationResponse>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('recruiting.accommodation.coordinate')) {
    return err({ code: 'forbidden' });
  }
  if (!isAccommodationResponseInput(input)) return err({ code: 'invalid_input' });
  const request = await repository.getRequest(context.organizationId, input.requestId);
  if (!request) return err({ code: 'not_found' });
  if (request.coordinatorPrincipalId !== context.principal.id) return err({ code: 'forbidden' });
  if (request.requesterPrincipalId == null) return err({ code: 'conflict' });
  const response = await repository.respondToRequest(
    context.organizationId,
    input.requestId,
    context.principal.id,
    input.message,
    context.now,
  );
  return response ? ok(response) : err({ code: 'conflict' });
}

export async function getAccommodationResponseForCandidate(
  context: ExecutionContext,
  input: unknown,
  repository: AccommodationRepository,
): Promise<Result<AccommodationResponse>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('recruiting.accommodation.request')) {
    return err({ code: 'forbidden' });
  }
  if (!isRequestIdInput(input)) return err({ code: 'invalid_input' });
  const response = await repository.getResponseForCandidate(
    context.organizationId,
    input.requestId,
    context.principal.id,
  );
  return response ? ok(response) : err({ code: 'not_found' });
}

function isAccommodationResponseInput(value: unknown): value is { readonly requestId: string; readonly message: string } {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return Object.keys(record).length === 2
    && 'requestId' in record
    && 'message' in record
    && isUuid(record.requestId)
    && isText(record.message);
}

function isAccommodationAssignmentInput(value: unknown): value is AccommodationAssignmentInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  const keys = ['vacancyId', 'applicationId', 'candidatePrincipalId', 'coordinatorPrincipalId'];
  return Object.keys(record).length === keys.length
    && keys.every((key) => key in record)
    && isUuid(record.vacancyId)
    && isUuid(record.applicationId)
    && isUuid(record.candidatePrincipalId)
    && isUuid(record.coordinatorPrincipalId);
}

function isAccommodationRequestInput(value: unknown): value is AccommodationRequestInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  const keys = ['vacancyId', 'applicationId', 'requestedAdjustment', 'selectionLogistics'];
  return Object.keys(record).length === keys.length
    && keys.every((key) => key in record)
    && isUuid(record.vacancyId)
    && isUuid(record.applicationId)
    && isText(record.requestedAdjustment)
    && isText(record.selectionLogistics);
}

function isRequestIdInput(value: unknown): value is { readonly requestId: string } {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return Object.keys(record).length === 1 && isUuid(record.requestId);
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && !value.includes('\u0000');
}

function isUuid(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
