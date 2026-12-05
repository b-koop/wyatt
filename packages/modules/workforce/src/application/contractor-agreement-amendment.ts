import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import { canPublishAgreement, type AgreementPublicationApprovalGate } from './agreement-publication-approval.ts';
import { readContractorAgreementCompensation, readContractorAgreementDraftId, type RecordContractorAgreementDraftInput } from './contractor-agreement-draft.ts';

type ContractorTerms = Pick<RecordContractorAgreementDraftInput, 'scope' | 'compensation'>;

export type ProposeContractorAgreementAmendmentInput = Partial<ContractorTerms> & { readonly draftId: string };

export type RecordedContractorAgreementAmendment = {
  readonly amendmentId: string;
  readonly draftId: string;
  readonly existingTerms: ContractorTerms;
  readonly proposedChanges: Partial<ContractorTerms>;
};

export type ContractorAgreementAmendment = RecordedContractorAgreementAmendment & {
  readonly status: 'proposed';
  readonly approvalRequirement: 'requires_assessment';
  readonly signatureRequirement: 'requires_assessment';
  readonly effectiveTiming: 'unknown';
};

export interface ContractorAgreementAmendmentRepository {
  findPublishedTerms(context: ExecutionContext, draftId: string): Promise<ContractorTerms | undefined>;
  propose(context: ExecutionContext, input: ProposeContractorAgreementAmendmentInput): Promise<string>;
  publish(context: ExecutionContext, amendmentId: string): Promise<boolean>;
  findPublishedForContractor(context: ExecutionContext, amendmentIds: readonly string[]): Promise<readonly RecordedContractorAgreementAmendment[]>;
  find(context: ExecutionContext, amendmentId: string): Promise<RecordedContractorAgreementAmendment | undefined>;
}

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function proposeContractorAgreementAmendment(
  context: ExecutionContext,
  input: unknown,
  repository: ContractorAgreementAmendmentRepository,
): Promise<Result<string>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.contractor_agreement_amendment.propose')) {
    return err({ code: 'forbidden' });
  }
  const draftId = readContractorAgreementDraftId(input);
  if (!draftId) return err({ code: 'invalid_input' });
  const { scope: value, compensation: compensationInput } = input as Record<string, unknown>;
  const scope = typeof value === 'string' && value.length <= 4000 && !value.includes('\0') ? value.trim() : undefined;
  const compensation = readContractorAgreementCompensation(compensationInput);
  if ((value !== undefined && !scope) || (compensationInput !== undefined && !compensation) || (!scope && !compensation)) {
    return err({ code: 'invalid_input' });
  }
  const existing = await repository.findPublishedTerms(context, draftId);
  if (!existing) return err({ code: 'not_found' });

  const current = existing.compensation;
  const changedCompensation = compensation && (compensation.amountMinor !== current.amountMinor
    || compensation.currency !== current.currency || compensation.paymentBasis !== current.paymentBasis) ? compensation : undefined;
  const changedScope = scope !== existing.scope ? scope : undefined;
  if (!changedScope && !changedCompensation) return err({ code: 'invalid_input' });
  return ok(await repository.propose(context, { draftId, scope: changedScope, compensation: changedCompensation }));
}

export async function getContractorAgreementAmendment(
  context: ExecutionContext,
  input: unknown,
  repository: ContractorAgreementAmendmentRepository,
): Promise<Result<ContractorAgreementAmendment>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.contractor_agreement_amendment.read')) {
    return err({ code: 'forbidden' });
  }
  const id = input && typeof input === 'object' && 'amendmentId' in input ? input.amendmentId : undefined;
  if (typeof id !== 'string' || !UUID.test(id)) return err({ code: 'invalid_input' });
  const record = await repository.find(context, id);
  return record ? ok({
    ...record, status: 'proposed', approvalRequirement: 'requires_assessment',
    signatureRequirement: 'requires_assessment', effectiveTiming: 'unknown',
  }) : err({ code: 'not_found' });
}

export type CompareContractorAgreementAmendmentsInput = {
  readonly firstAmendmentId: string;
  readonly secondAmendmentId: string;
};

export type ContractorAgreementAmendmentComparison = {
  readonly amendments: readonly [RecordedContractorAgreementAmendment, RecordedContractorAgreementAmendment];
  readonly conflictingTerms: readonly (keyof ContractorTerms)[];
  readonly precedence: 'undetermined';
};

export async function publishContractorAgreementAmendment(
  context: ExecutionContext,
  input: unknown,
  repository: ContractorAgreementAmendmentRepository,
  approvalGate?: AgreementPublicationApprovalGate,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.contractor_agreement_amendment.publish')) {
    return err({ code: 'forbidden' });
  }
  const id = input && typeof input === 'object' && 'amendmentId' in input ? input.amendmentId : undefined;
  if (typeof id !== 'string' || !UUID.test(id)) return err({ code: 'invalid_input' });
  if (!await canPublishAgreement('contracts.contractor_agreement.send', id, approvalGate)) return err({ code: 'conflict' });
  return await repository.publish(context, id) ? ok(true) : err({ code: 'not_found' });
}

export async function compareOwnContractorAgreementAmendments(
  context: ExecutionContext,
  input: unknown,
  repository: ContractorAgreementAmendmentRepository,
): Promise<Result<ContractorAgreementAmendmentComparison>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { firstAmendmentId, secondAmendmentId } = input as Record<string, unknown>;
  if (typeof firstAmendmentId !== 'string' || !UUID.test(firstAmendmentId)
    || typeof secondAmendmentId !== 'string' || !UUID.test(secondAmendmentId)
    || firstAmendmentId.toLowerCase() === secondAmendmentId.toLowerCase()) return err({ code: 'invalid_input' });

  const amendments = await repository.findPublishedForContractor(context, [firstAmendmentId, secondAmendmentId]);
  const first = amendments.find(amendment => amendment.amendmentId === firstAmendmentId.toLowerCase());
  const second = amendments.find(amendment => amendment.amendmentId === secondAmendmentId.toLowerCase());
  if (!first || !second || first.draftId !== second.draftId) return err({ code: 'not_found' });

  const conflictingTerms: (keyof ContractorTerms)[] = [];
  const a = first.proposedChanges;
  const b = second.proposedChanges;
  if (a.scope !== undefined && b.scope !== undefined && a.scope !== b.scope) conflictingTerms.push('scope');
  if (a.compensation && b.compensation && (
    a.compensation.amountMinor !== b.compensation.amountMinor || a.compensation.currency !== b.compensation.currency
    || a.compensation.paymentBasis !== b.compensation.paymentBasis
  )) conflictingTerms.push('compensation');
  return ok({ amendments: [first, second], conflictingTerms, precedence: 'undetermined' });
}
