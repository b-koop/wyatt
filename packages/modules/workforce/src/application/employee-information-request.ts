import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';

export interface SubmitEmployeeInformationRequestInput {
  readonly requestedInformation: string;
}

export interface DecideEmployeeInformationRequestInput {
  readonly requestId: string;
  readonly outcome: 'unavailable' | 'provided_separately';
}

export type EmployeeInformationRequest = {
  readonly requestId: string;
  readonly route: 'personal_data_access_review';
} & (
  | { readonly status: 'pending' }
  | { readonly status: 'decided'; readonly outcome: DecideEmployeeInformationRequestInput['outcome'] }
);

export interface PendingEmployeeInformationRequest extends SubmitEmployeeInformationRequestInput {
  readonly requestId: string;
  readonly employeeProfileId: string;
  readonly submittedAt: Date;
}

export interface EmployeeInformationRequestRepository {
  submit(context: ExecutionContext, requestedInformation: string): Promise<string | undefined>;
  findOwn(context: ExecutionContext, requestId: string): Promise<{ outcome: DecideEmployeeInformationRequestInput['outcome'] | null } | undefined>;
  listPending(context: ExecutionContext): Promise<PendingEmployeeInformationRequest[]>;
  decide(context: ExecutionContext, input: DecideEmployeeInformationRequestInput): Promise<boolean>;
}

const REVIEW_PERMISSION = 'workforce.employee_information_request.review';
const REQUEST_ID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const ROUTE = 'personal_data_access_review';

export async function submitEmployeeInformationRequest(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeInformationRequestRepository,
): Promise<Result<EmployeeInformationRequest>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const text = input && typeof input === 'object' && 'requestedInformation' in input ? input.requestedInformation : undefined;
  if (typeof text !== 'string' || !text.trim() || text.length > 2000 || text.includes('\0')) {
    return err({ code: 'invalid_input' });
  }
  const requestId = await repository.submit(context, text.trim());
  return requestId ? ok({ requestId, route: ROUTE, status: 'pending' }) : err({ code: 'not_found' });
}

export async function getOwnEmployeeInformationRequest(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeInformationRequestRepository,
): Promise<Result<EmployeeInformationRequest>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const requestId = input && typeof input === 'object' && 'requestId' in input ? input.requestId : undefined;
  if (typeof requestId !== 'string' || !REQUEST_ID.test(requestId)) return err({ code: 'invalid_input' });
  const request = await repository.findOwn(context, requestId);
  if (!request) return err({ code: 'not_found' });
  return request.outcome
    ? ok({ requestId, route: ROUTE, status: 'decided', outcome: request.outcome })
    : ok({ requestId, route: ROUTE, status: 'pending' });
}

export async function listEmployeeInformationRequestsForReview(
  context: ExecutionContext,
  repository: EmployeeInformationRequestRepository,
): Promise<Result<PendingEmployeeInformationRequest[]>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes(REVIEW_PERMISSION)) {
    return err({ code: 'forbidden' });
  }
  return ok(await repository.listPending(context));
}

export async function decideEmployeeInformationRequest(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeInformationRequestRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes(REVIEW_PERMISSION)) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { requestId, outcome } = input as Record<string, unknown>;
  if (typeof requestId !== 'string' || !REQUEST_ID.test(requestId)
    || (outcome !== 'unavailable' && outcome !== 'provided_separately')) {
    return err({ code: 'invalid_input' });
  }
  const decided = await repository.decide(context, { requestId, outcome });
  return decided ? ok(true) : err({ code: 'conflict' });
}
