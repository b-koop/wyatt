import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';

export type RecordEmployeeAgreementDraftInput = {
  readonly employeeProfileId: string;
  readonly proposedRole: string;
  readonly workLocation: string;
  readonly proposedTerms: string;
};

export type EmployeeAgreementDraft = RecordEmployeeAgreementDraftInput & {
  readonly agreementId: string;
  readonly status: 'draft';
};

export interface EmployeeAgreementDraftRepository {
  record(context: ExecutionContext, input: RecordEmployeeAgreementDraftInput): Promise<string | undefined>;
  find(context: ExecutionContext, agreementId: string): Promise<RecordEmployeeAgreementDraftInput | undefined>;
}

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function readText(value: unknown, maxLength: number): string | undefined {
  if (typeof value !== 'string' || value.length > maxLength || value.includes('\0')) return undefined;
  return value.trim() || undefined;
}

export async function recordEmployeeAgreementDraft(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeAgreementDraftRepository,
): Promise<Result<string>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.employee_agreement_draft.record')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const values = input as Record<string, unknown>;
  const { employeeProfileId } = values;
  const proposedRole = readText(values.proposedRole, 200);
  const workLocation = readText(values.workLocation, 200);
  const proposedTerms = readText(values.proposedTerms, 20000);
  if (typeof employeeProfileId !== 'string' || !UUID.test(employeeProfileId)
    || !proposedRole || !workLocation || !proposedTerms) return err({ code: 'invalid_input' });

  const agreementId = await repository.record(context, { employeeProfileId, proposedRole, workLocation, proposedTerms });
  return agreementId ? ok(agreementId) : err({ code: 'not_found' });
}

export async function getEmployeeAgreementDraft(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeAgreementDraftRepository,
): Promise<Result<EmployeeAgreementDraft>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.employee_agreement_draft.read')) {
    return err({ code: 'forbidden' });
  }
  const id = input && typeof input === 'object' && 'agreementId' in input ? input.agreementId : undefined;
  if (typeof id !== 'string' || !UUID.test(id)) return err({ code: 'invalid_input' });
  const draft = await repository.find(context, id);
  return draft ? ok({ ...draft, agreementId: id, status: 'draft' }) : err({ code: 'not_found' });
}
