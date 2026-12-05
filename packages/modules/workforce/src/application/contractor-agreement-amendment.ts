import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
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
