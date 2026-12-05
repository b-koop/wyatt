import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';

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

function readCompensation(input: unknown): RecordContractorAgreementDraftInput['compensation'] | undefined {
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
  const compensation = readCompensation(values.compensation);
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
