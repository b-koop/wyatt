import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import { canPublishAgreement, type AgreementPublicationApprovalGate } from './agreement-publication-approval.ts';
import { isDateOnly } from '../domain/employee-profile-status.ts';
import type { EmployeeAgreementProgress } from './employee-agreement-progress.ts';

export type RecordEmployeeAgreementDraftInput = {
  readonly employeeProfileId: string;
  readonly proposedRole: string;
  readonly workLocation: string;
  readonly proposedTerms: string;
  readonly responseDeadline?: string;
};

export type EmployeeAgreementDraft = RecordEmployeeAgreementDraftInput & {
  readonly agreementId: string;
  readonly status: 'draft';
};

export type OwnEmployeeAgreementTerms = Omit<RecordEmployeeAgreementDraftInput, 'employeeProfileId'> & {
  readonly agreementId: string;
  readonly responseStatus: EmployeeAgreementProgress['responseStatus'];
  readonly signatureSequence: 'governed_by_agreement';
  readonly legalEffect: 'requires_assessment';
  readonly deadlineStatus?: 'within_deadline' | 'past_deadline';
};

export type SendApprovedEmployeeAgreementInput = {
  readonly agreementId: string;
  readonly employeeProfileId: string;
};

export type EmployeeAgreementSignatureRequest = SendApprovedEmployeeAgreementInput & {
  readonly signerPrincipalId: string;
  readonly signatureStatus: 'awaiting_signature';
  readonly legalEffect: 'requires_assessment';
};

export interface EmployeeAgreementDraftRepository {
  record(context: ExecutionContext, input: RecordEmployeeAgreementDraftInput): Promise<string | undefined>;
  sendForSignature(context: ExecutionContext, input: SendApprovedEmployeeAgreementInput): Promise<Pick<EmployeeAgreementSignatureRequest, 'signerPrincipalId'> | undefined>;
  publish(context: ExecutionContext, agreementId: string): Promise<boolean>;
  findPublishedForEmployee(context: ExecutionContext, agreementId: string): Promise<Pick<OwnEmployeeAgreementTerms,
    'proposedRole' | 'workLocation' | 'proposedTerms' | 'responseStatus' | 'responseDeadline'> | undefined>;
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
  const { employeeProfileId, responseDeadline } = values;
  const proposedRole = readText(values.proposedRole, 200);
  const workLocation = readText(values.workLocation, 200);
  const proposedTerms = readText(values.proposedTerms, 20000);
  if (typeof employeeProfileId !== 'string' || !UUID.test(employeeProfileId)
    || !proposedRole || !workLocation || !proposedTerms
    || (responseDeadline !== undefined && (
      typeof responseDeadline !== 'string' || responseDeadline.startsWith('0000') || !isDateOnly(responseDeadline)
    ))) return err({ code: 'invalid_input' });

  const agreementId = await repository.record(context, { employeeProfileId, proposedRole, workLocation, proposedTerms, responseDeadline });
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

export async function publishEmployeeAgreementTerms(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeAgreementDraftRepository,
  approvalGate?: AgreementPublicationApprovalGate,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.employee_agreement_terms.publish')) {
    return err({ code: 'forbidden' });
  }
  const id = input && typeof input === 'object' && 'agreementId' in input ? input.agreementId : undefined;
  if (typeof id !== 'string' || !UUID.test(id)) return err({ code: 'invalid_input' });
  if (!await canPublishAgreement('contracts.employee_agreement.send', id, approvalGate)) return err({ code: 'conflict' });
  return await repository.publish(context, id) ? ok(true) : err({ code: 'not_found' });
}

export async function getOwnEmployeeAgreementTerms(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeAgreementDraftRepository,
): Promise<Result<OwnEmployeeAgreementTerms>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const id = input && typeof input === 'object' && 'agreementId' in input ? input.agreementId : undefined;
  if (typeof id !== 'string' || !UUID.test(id)) return err({ code: 'invalid_input' });
  const terms = await repository.findPublishedForEmployee(context, id);
  if (!terms) return err({ code: 'not_found' });
  const deadlineStatus = terms.responseDeadline === undefined ? undefined
    : terms.responseDeadline < context.now.toISOString().slice(0, 10) ? 'past_deadline' : 'within_deadline';
  return ok({
    ...terms, agreementId: id, signatureSequence: 'governed_by_agreement', legalEffect: 'requires_assessment',
    ...(deadlineStatus === undefined ? {} : { deadlineStatus }),
  });
}

export type EmployeeAgreementLocationReview = {
  readonly agreementId: string;
  readonly draftWorkLocation: string;
  readonly currentWorkLocation: string | null;
  readonly status: 'no_location_change' | 'location_terms_review_required' | 'current_location_unknown';
  readonly correctionSteps: 'unknown';
  readonly approvalRequirement: 'unknown';
  readonly signatureProcess: 'unknown';
};

export async function reviewEmployeeAgreementLocation(
  context: ExecutionContext,
  input: unknown,
  repository: Pick<EmployeeAgreementDraftRepository, 'find'>,
  currentWorkLocation: (employeeProfileId: string) => Promise<string | undefined>,
): Promise<Result<EmployeeAgreementLocationReview>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.employee_agreement_location.review')) {
    return err({ code: 'forbidden' });
  }
  const agreementId = input && typeof input === 'object' && 'agreementId' in input ? input.agreementId : undefined;
  if (typeof agreementId !== 'string' || !UUID.test(agreementId)) return err({ code: 'invalid_input' });
  const draft = await repository.find(context, agreementId);
  if (!draft) return err({ code: 'not_found' });

  const current = (await currentWorkLocation(draft.employeeProfileId))?.trim() || null;
  const status = current === null ? 'current_location_unknown'
    : current === draft.workLocation ? 'no_location_change' : 'location_terms_review_required';
  return ok({
    agreementId, draftWorkLocation: draft.workLocation, currentWorkLocation: current, status,
    correctionSteps: 'unknown', approvalRequirement: 'unknown', signatureProcess: 'unknown',
  });
}

export async function sendApprovedEmployeeAgreement(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeAgreementDraftRepository,
  approvalGate?: AgreementPublicationApprovalGate,
): Promise<Result<EmployeeAgreementSignatureRequest>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.employee_agreement_terms.publish')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { agreementId, employeeProfileId } = input as Record<string, unknown>;
  if (typeof agreementId !== 'string' || !UUID.test(agreementId)
    || typeof employeeProfileId !== 'string' || !UUID.test(employeeProfileId)) return err({ code: 'invalid_input' });

  const approval = await approvalGate?.({ action: 'contracts.employee_agreement.send', subjectId: agreementId });
  if (!approval || typeof approval !== 'object' || !('configured' in approval) || approval.configured !== true
    || !('status' in approval) || approval.status !== 'approved') return err({ code: 'conflict' });

  const request = await repository.sendForSignature(context, { agreementId, employeeProfileId });
  return request ? ok({
    ...request, agreementId, employeeProfileId, signatureStatus: 'awaiting_signature', legalEffect: 'requires_assessment',
  }) : err({ code: 'not_found' });
}
