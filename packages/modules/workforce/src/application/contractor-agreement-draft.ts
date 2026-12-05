import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import { canPublishAgreement, type AgreementPublicationApprovalGate } from './agreement-publication-approval.ts';

export type RecordContractorAgreementDraftInput = {
  readonly contractorProfileId: string;
  readonly engagingParty: string;
  readonly contractorParty: string;
  readonly scope: string;
  readonly compensation: {
    readonly amountMinor: number;
    readonly currency: string;
    readonly paymentBasis: string;
  };
};

export type ContractorAgreementDraft = RecordContractorAgreementDraftInput & {
  readonly draftId: string;
  readonly status: 'draft';
  readonly classification: 'requires_assessment';
};

export interface ContractorAgreementDraftRepository {
  record(context: ExecutionContext, input: RecordContractorAgreementDraftInput): Promise<string | undefined>;
  find(context: ExecutionContext, draftId: string): Promise<RecordContractorAgreementDraftInput | undefined>;
}

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function readText(value: unknown, maxLength: number): string | undefined {
  return typeof value === 'string' && value.length <= maxLength && !value.includes('\0') ? value.trim() || undefined : undefined;
}

export function readContractorAgreementCompensation(input: unknown): RecordContractorAgreementDraftInput['compensation'] | undefined {
  if (!input || typeof input !== 'object') return undefined;
  const { amountMinor, currency, paymentBasis: value } = input as Record<string, unknown>;
  const paymentBasis = readText(value, 1000);
  if (typeof amountMinor !== 'number' || !Number.isSafeInteger(amountMinor) || amountMinor < 0
    || typeof currency !== 'string' || !/^[A-Z]{3}$/.test(currency) || !paymentBasis) return undefined;
  return { amountMinor, currency, paymentBasis };
}

export async function recordContractorAgreementDraft(
  context: ExecutionContext,
  input: unknown,
  repository: ContractorAgreementDraftRepository,
): Promise<Result<string>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.contractor_agreement_draft.record')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const values = input as Record<string, unknown>;
  const { contractorProfileId } = values;
  const engagingParty = readText(values.engagingParty, 200);
  const contractorParty = readText(values.contractorParty, 200);
  const scope = readText(values.scope, 4000);
  const compensation = readContractorAgreementCompensation(values.compensation);
  if (typeof contractorProfileId !== 'string' || !UUID.test(contractorProfileId)
    || !engagingParty || !contractorParty || !scope || !compensation) return err({ code: 'invalid_input' });
  const draftId = await repository.record(context, { contractorProfileId, engagingParty, contractorParty, scope, compensation });
  return draftId ? ok(draftId) : err({ code: 'not_found' });
}

export async function getContractorAgreementDraft(
  context: ExecutionContext,
  input: unknown,
  repository: ContractorAgreementDraftRepository,
): Promise<Result<ContractorAgreementDraft>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.contractor_agreement_draft.read')) {
    return err({ code: 'forbidden' });
  }
  const draftId = input && typeof input === 'object' && 'draftId' in input ? input.draftId : undefined;
  if (typeof draftId !== 'string' || !UUID.test(draftId)) return err({ code: 'invalid_input' });
  const draft = await repository.find(context, draftId);
  return draft ? ok({ ...draft, draftId, status: 'draft', classification: 'requires_assessment' }) : err({ code: 'not_found' });
}

export type OwnContractorAgreementTerms = RecordContractorAgreementDraftInput & {
  readonly draftId: string;
  readonly responseStatus: 'awaiting_contractor';
  readonly signatureSequence: 'unknown';
  readonly effectiveDate: 'unknown';
};

export type ContractorAgreementStatus = {
  draftId: string;
  responseStatus: 'awaiting_contractor';
  nextResponsibleParty: 'contractor';
};

interface ContractorAgreementPublicationRepository {
  canReadPublishedStatus(context: ExecutionContext, draftId: string, canReadAsAdministrator: boolean): Promise<boolean>;
  publish(context: ExecutionContext, draftId: string): Promise<boolean>;
  findPublishedForContractor(context: ExecutionContext, draftId: string): Promise<RecordContractorAgreementDraftInput | undefined>;
}

export function readContractorAgreementDraftId(input: unknown): string | undefined {
  const draftId = input && typeof input === 'object' && 'draftId' in input ? input.draftId : undefined;
  return typeof draftId === 'string' && UUID.test(draftId) ? draftId : undefined;
}

export async function publishContractorAgreementTerms(
  context: ExecutionContext,
  input: unknown,
  repository: ContractorAgreementPublicationRepository,
  approvalGate?: AgreementPublicationApprovalGate,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.contractor_agreement_terms.publish')) {
    return err({ code: 'forbidden' });
  }
  const draftId = readContractorAgreementDraftId(input);
  if (!draftId) return err({ code: 'invalid_input' });
  if (!await canPublishAgreement('contracts.contractor_agreement.send', draftId, approvalGate)) return err({ code: 'conflict' });

  const published = await repository.publish(context, draftId);
  return published ? ok(true) : err({ code: 'not_found' });
}

export async function getOwnContractorAgreementTerms(
  context: ExecutionContext,
  input: unknown,
  repository: ContractorAgreementPublicationRepository,
): Promise<Result<OwnContractorAgreementTerms>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const draftId = readContractorAgreementDraftId(input);
  if (!draftId) return err({ code: 'invalid_input' });
  const terms = await repository.findPublishedForContractor(context, draftId);
  return terms ? ok({
    ...terms, draftId, responseStatus: 'awaiting_contractor', signatureSequence: 'unknown', effectiveDate: 'unknown',
  }) : err({ code: 'not_found' });
}

export async function getContractorAgreementStatus(
  context: ExecutionContext,
  input: unknown,
  repository: ContractorAgreementPublicationRepository,
): Promise<Result<ContractorAgreementStatus>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const draftId = readContractorAgreementDraftId(input);
  if (!draftId) return err({ code: 'invalid_input' });
  const canReadAsAdministrator = context.principal.permissions.includes('workforce.contractor_agreement_draft.read');
  return await repository.canReadPublishedStatus(context, draftId, canReadAsAdministrator)
    ? ok({ draftId, responseStatus: 'awaiting_contractor', nextResponsibleParty: 'contractor' })
    : err({ code: 'not_found' });
}
