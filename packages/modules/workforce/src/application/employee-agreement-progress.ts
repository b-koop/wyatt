import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';

const reviewStatuses = ['unknown', 'preparing', 'in_review', 'reviewed'] as const;
const responseStatuses = ['unknown', 'awaiting_response', 'response_received'] as const;

type ReviewStatus = typeof reviewStatuses[number];
type ResponseStatus = typeof responseStatuses[number];

interface ProgressChanges {
  readonly reviewStatus?: ReviewStatus;
  readonly responseStatus?: ResponseStatus;
}

export type RecordEmployeeAgreementProgressInput = ProgressChanges & (
  | { readonly employeeProfileId: string }
  | { readonly agreementId: string; readonly expectedRevision: number }
);

export type EmployeeAgreementProgress = {
  readonly agreementId: string;
  readonly employeeProfileId: string;
  readonly reviewStatus: ReviewStatus;
  readonly responseStatus: ResponseStatus;
  readonly revision: number;
};

export interface EmployeeAgreementProgressRepository {
  create(context: ExecutionContext, input: ProgressChanges & { employeeProfileId: string }): Promise<EmployeeAgreementProgress | undefined>;
  update(context: ExecutionContext, input: ProgressChanges & { agreementId: string; expectedRevision: number }): Promise<EmployeeAgreementProgress | undefined>;
  find(context: ExecutionContext, agreementId: string): Promise<EmployeeAgreementProgress | undefined>;
}

function isId(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
}

function isStatus<T extends string>(value: unknown, statuses: readonly T[]): value is T {
  return statuses.some(status => status === value);
}

export async function recordEmployeeAgreementProgress(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeAgreementProgressRepository,
): Promise<Result<EmployeeAgreementProgress>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.employee_agreement_progress.record')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { agreementId, expectedRevision, employeeProfileId, reviewStatus, responseStatus } = input as Record<string, unknown>;
  if ((reviewStatus !== undefined && !isStatus(reviewStatus, reviewStatuses))
    || (responseStatus !== undefined && !isStatus(responseStatus, responseStatuses))
    || (reviewStatus === undefined && responseStatus === undefined)) return err({ code: 'invalid_input' });
  const changes = { reviewStatus, responseStatus };
  if (agreementId === undefined) {
    if (!isId(employeeProfileId) || expectedRevision !== undefined) return err({ code: 'invalid_input' });
    const created = await repository.create(context, { employeeProfileId, ...changes });
    return created ? ok(created) : err({ code: 'not_found' });
  }

  if (!isId(agreementId) || employeeProfileId !== undefined || typeof expectedRevision !== 'number'
    || !Number.isInteger(expectedRevision) || expectedRevision < 1 || expectedRevision >= 2147483647) {
    return err({ code: 'invalid_input' });
  }
  const updated = await repository.update(context, { agreementId, expectedRevision, ...changes });
  return updated ? ok(updated) : err({ code: 'conflict' });
}

export async function getEmployeeAgreementProgress(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeAgreementProgressRepository,
): Promise<Result<EmployeeAgreementProgress>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.employee_agreement_progress.read')) {
    return err({ code: 'forbidden' });
  }
  const agreementId = input && typeof input === 'object' && 'agreementId' in input ? input.agreementId : undefined;
  if (!isId(agreementId)) return err({ code: 'invalid_input' });
  const progress = await repository.find(context, agreementId);
  return progress ? ok(progress) : err({ code: 'not_found' });
}
