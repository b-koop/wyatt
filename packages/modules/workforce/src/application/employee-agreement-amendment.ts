import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import { canPublishAgreement, type AgreementPublicationApprovalGate } from './agreement-publication-approval.ts';

export type ProposeEmployeeAgreementAmendmentInput = {
  readonly agreementId: string;
  readonly proposedTerms: string;
};

export type OwnEmployeeAgreementAmendment = ProposeEmployeeAgreementAmendmentInput & {
  readonly amendmentId: string;
  readonly existingTerms: string;
  readonly status: 'proposed';
  readonly effectiveTiming: 'unknown';
  readonly legalEffect: 'requires_assessment';
};

type RecordedAmendment = Pick<OwnEmployeeAgreementAmendment, 'agreementId' | 'amendmentId' | 'existingTerms' | 'proposedTerms'>;

export interface EmployeeAgreementAmendmentRepository {
  propose(context: ExecutionContext, input: ProposeEmployeeAgreementAmendmentInput): Promise<string | undefined>;
  publish(context: ExecutionContext, amendmentId: string): Promise<boolean>;
  findPublishedForEmployee(context: ExecutionContext, amendmentId: string): Promise<RecordedAmendment | undefined>;
}

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function readAmendmentId(input: unknown): string | undefined {
  const id = input && typeof input === 'object' && 'amendmentId' in input ? input.amendmentId : undefined;
  return typeof id === 'string' && UUID.test(id) ? id : undefined;
}

export async function proposeEmployeeAgreementAmendment(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeAgreementAmendmentRepository,
): Promise<Result<string>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.employee_agreement_amendment.propose')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { agreementId, proposedTerms } = input as Record<string, unknown>;
  if (typeof agreementId !== 'string' || !UUID.test(agreementId)
    || typeof proposedTerms !== 'string' || !proposedTerms.trim() || proposedTerms.length > 20000 || proposedTerms.includes('\0')) {
    return err({ code: 'invalid_input' });
  }
  const id = await repository.propose(context, { agreementId, proposedTerms: proposedTerms.trim() });
  return id ? ok(id) : err({ code: 'not_found' });
}

export async function publishEmployeeAgreementAmendment(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeAgreementAmendmentRepository,
  approvalGate?: AgreementPublicationApprovalGate,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.employee_agreement_amendment.publish')) {
    return err({ code: 'forbidden' });
  }
  const id = readAmendmentId(input);
  if (!id) return err({ code: 'invalid_input' });
  if (!await canPublishAgreement('contracts.employee_agreement.send', id, approvalGate)) return err({ code: 'conflict' });
  return await repository.publish(context, id) ? ok(true) : err({ code: 'not_found' });
}

export async function getOwnEmployeeAgreementAmendment(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeAgreementAmendmentRepository,
): Promise<Result<OwnEmployeeAgreementAmendment>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const id = readAmendmentId(input);
  if (!id) return err({ code: 'invalid_input' });
  const proposal = await repository.findPublishedForEmployee(context, id);
  return proposal ? ok({
    ...proposal, status: 'proposed', effectiveTiming: 'unknown', legalEffect: 'requires_assessment',
  }) : err({ code: 'not_found' });
}
