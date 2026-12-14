import { err, ok, type ExecutionContext } from '@wyatt/kernel';

export type RequestEmployeeEvidenceInput = { employeePrincipalId: string; requirement: string };
export type SubmitEmployeeEvidenceInput = { requestId: string; documentReference: string };
export type ReviewEmployeeEvidenceInput = { requestId: string } & (
  | { outcome: 'complete' }
  | { outcome: 'needs_correction'; reason: string }
);
export type EmployeeEvidenceReview = {
  requirement: string;
  documentReference: string | null;
  status: 'requested' | 'submitted' | 'complete' | 'needs_correction';
  reason: string | null;
};

export type AssignedEmployeeEvidence = Pick<EmployeeEvidenceReview, 'requirement' | 'status'> & {
  readonly requestId: string;
  readonly employeePrincipalId: string;
};

export interface EmployeeEvidenceRepository {
  request(context: ExecutionContext, input: RequestEmployeeEvidenceInput): Promise<string | undefined>;
  submit(context: ExecutionContext, input: SubmitEmployeeEvidenceInput): Promise<boolean>;
  read(context: ExecutionContext, id: string): Promise<EmployeeEvidenceReview | undefined>;
  listAssigned(context: ExecutionContext): Promise<readonly AssignedEmployeeEvidence[]>;
  review(context: ExecutionContext, input: ReviewEmployeeEvidenceInput): Promise<boolean>;
}

function readId(value: unknown) {
  return typeof value === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value) ? value : undefined;
}
function text(value: unknown, length: number) {
  return typeof value === 'string' && value.length <= length && !value.includes('\0') ? value.trim() || undefined : undefined;
}
function fields(input: unknown) {
  return input && typeof input === 'object' ? input as Record<string, unknown> : {};
}
function canReview(context: ExecutionContext) {
  return context.principal.kind === 'user' && context.principal.permissions.includes('onboarding.employee.evidence.review');
}

export async function requestEmployeeEvidence(context: ExecutionContext, input: unknown, repository: EmployeeEvidenceRepository) {
  if (!canReview(context)) return err({ code: 'forbidden' });
  const data = fields(input);
  const employeePrincipalId = text(data.employeePrincipalId, 200);
  const requirement = text(data.requirement, 200);
  if (!employeePrincipalId || !requirement) return err({ code: 'invalid_input' });
  const id = await repository.request(context, { employeePrincipalId, requirement });
  return id ? ok(id) : err({ code: 'not_found' });
}

export async function submitOwnEmployeeEvidence(context: ExecutionContext, input: unknown, repository: EmployeeEvidenceRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const data = fields(input);
  const requestId = readId(data.requestId);
  const documentReference = readId(data.documentReference);
  if (!requestId || !documentReference) return err({ code: 'invalid_input' });
  return await repository.submit(context, { requestId, documentReference }) ? ok(true as const) : err({ code: 'not_found' });
}

export async function getEmployeeEvidenceForReview(context: ExecutionContext, input: unknown, repository: EmployeeEvidenceRepository) {
  if (!canReview(context)) return err({ code: 'forbidden' });
  const id = readId(fields(input).requestId);
  if (!id) return err({ code: 'invalid_input' });
  const evidence = await repository.read(context, id);
  return evidence ? ok(evidence) : err({ code: 'not_found' });
}

export async function listAssignedEmployeeEvidence(context: ExecutionContext, repository: EmployeeEvidenceRepository) {
  if (!canReview(context)) return err({ code: 'forbidden' });
  return ok(await repository.listAssigned(context));
}

export async function reviewEmployeeEvidence(context: ExecutionContext, input: unknown, repository: EmployeeEvidenceRepository) {
  if (!canReview(context)) return err({ code: 'forbidden' });
  const data = fields(input);
  const requestId = readId(data.requestId);
  const reason = text(data.reason, 1000);
  const review = data.outcome === 'complete' && requestId ? { requestId, outcome: 'complete' } as const
    : data.outcome === 'needs_correction' && requestId && reason ? { requestId, outcome: 'needs_correction', reason } as const : undefined;
  if (!review) return err({ code: 'invalid_input' });
  return await repository.review(context, review) ? ok(true as const) : err({ code: 'conflict' });
}
