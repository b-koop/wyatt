import { err, ok, type ExecutionContext } from '@wyatt/kernel';

export type RequestContractorDetailInput = { contractorProfileId: string; field: string };
export type SubmitOwnContractorDetailInput = { requestId: string; value: string };
export type ContractorDetailRequestStatus = {
  requestId: string;
  field: string;
  status: 'missing' | 'submitted';
  purposeQuestionStatus?: 'awaiting_explanation';
};

type RequestKind = 'detail' | 'evidence';
export type ReviewContractorEvidenceInput = { requestId: string } & (
  | { outcome: 'complete' }
  | { outcome: 'needs_correction'; reason: string }
);
export type ContractorEvidenceStatus = {
  requestId: string;
  field: string;
  documentReference: string | null;
  status: 'missing' | 'submitted' | 'complete' | 'needs_correction' | 'correction_received';
  reason: string | null;
};

export type ContractorDetailPurposeQuestion = {
  requestId: string;
  responsiblePrincipalId: string;
  status: 'awaiting_explanation';
};

export type ContractorEvidenceCorrectionStatus = {
  requestId: string;
  status: 'needs_correction' | 'correction_received';
  reason: string;
};

export interface ContractorDetailRequestRepository {
  submitCorrection(context: ExecutionContext, input: SubmitOwnContractorDetailInput): Promise<boolean>;
  readOwnCorrectionStatus(context: ExecutionContext, id: string): Promise<ContractorEvidenceCorrectionStatus | undefined>;
  askPurpose(context: ExecutionContext, requestId: string): Promise<ContractorDetailPurposeQuestion | undefined>;
  review(context: ExecutionContext, input: ReviewContractorEvidenceInput): Promise<boolean>;
  readEvidence(context: ExecutionContext, requestId: string): Promise<ContractorEvidenceStatus | undefined>;
  request(context: ExecutionContext, input: RequestContractorDetailInput, kind: RequestKind): Promise<string | undefined>;
  submit(context: ExecutionContext, input: SubmitOwnContractorDetailInput, kind: RequestKind): Promise<boolean>;
  list(context: ExecutionContext, contractorProfileId: string): Promise<readonly ContractorDetailRequestStatus[]>;
}

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
function readText(value: unknown, limit: number) {
  return typeof value === 'string' && value.length <= limit && !value.includes('\0') ? value.trim() || undefined : undefined;
}

function canManage(context: ExecutionContext, kind: RequestKind = 'detail') {
  return context.principal.kind === 'user' && context.principal.permissions.includes(kind === 'detail' ? 'workforce.contractor_details.manage' : 'workforce.contractor_evidence.manage');
}

export async function requestContractorDetail(context: ExecutionContext, input: unknown, repository: ContractorDetailRequestRepository, kind: RequestKind = 'detail') {
  if (!canManage(context, kind)) return err({ code: 'forbidden' });
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { contractorProfileId, field: rawField } = input as Record<string, unknown>;
  const field = readText(rawField, 200);
  if (typeof contractorProfileId !== 'string' || !uuid.test(contractorProfileId) || !field) return err({ code: 'invalid_input' });
  const id = await repository.request(context, { contractorProfileId, field }, kind);
  return id ? ok(id) : err({ code: 'conflict' });
}

export async function submitOwnContractorDetail(context: ExecutionContext, input: unknown, repository: ContractorDetailRequestRepository, kind: RequestKind = 'detail') {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { requestId, value: rawValue } = input as Record<string, unknown>;
  const value = readText(rawValue, 2000);
  if (typeof requestId !== 'string' || !uuid.test(requestId) || !value) return err({ code: 'invalid_input' });
  return await repository.submit(context, { requestId, value }, kind) ? ok(true as const) : err({ code: 'not_found' });
}

export async function listContractorDetailRequestStatuses(context: ExecutionContext, input: unknown, repository: ContractorDetailRequestRepository) {
  if (!canManage(context)) return err({ code: 'forbidden' });
  const id = input && typeof input === 'object' && 'contractorProfileId' in input ? input.contractorProfileId : undefined;
  if (typeof id !== 'string' || !uuid.test(id)) return err({ code: 'invalid_input' });
  return ok(await repository.list(context, id));
}

export async function readContractorEvidence(context: ExecutionContext, input: unknown, repository: ContractorDetailRequestRepository) {
  if (!canManage(context, 'evidence')) return err({ code: 'forbidden' });
  const id = input && typeof input === 'object' && 'requestId' in input ? input.requestId : undefined;
  if (typeof id !== 'string' || !uuid.test(id)) return err({ code: 'invalid_input' });
  const evidence = await repository.readEvidence(context, id);
  return evidence ? ok(evidence) : err({ code: 'not_found' });
}

export async function reviewContractorEvidence(context: ExecutionContext, input: unknown, repository: ContractorDetailRequestRepository) {
  if (!canManage(context, 'evidence')) return err({ code: 'forbidden' });
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { requestId, outcome, reason: rawReason } = input as Record<string, unknown>;
  if (typeof requestId !== 'string' || !uuid.test(requestId)) return err({ code: 'invalid_input' });
  const reason = readText(rawReason, 1000);
  const review = outcome === 'complete' ? { requestId, outcome } as const
    : outcome === 'needs_correction' && reason ? { requestId, outcome, reason } as const : undefined;
  if (!review) return err({ code: 'invalid_input' });
  return await repository.review(context, review) ? ok(true as const) : err({ code: 'conflict' });
}

export async function askOwnContractorDetailPurpose(context: ExecutionContext, input: unknown, repository: ContractorDetailRequestRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const id = input && typeof input === 'object' && 'requestId' in input ? input.requestId : undefined;
  if (typeof id !== 'string' || !uuid.test(id)) return err({ code: 'invalid_input' });
  const question = await repository.askPurpose(context, id);
  return question ? ok(question) : err({ code: 'not_found' });
}

export async function submitOwnContractorEvidenceCorrection(context: ExecutionContext, input: unknown, repository: ContractorDetailRequestRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { requestId, value: rawValue } = input as Record<string, unknown>;
  const value = readText(rawValue, 2000);
  if (typeof requestId !== 'string' || !uuid.test(requestId) || !value) return err({ code: 'invalid_input' });
  return await repository.submitCorrection(context, { requestId, value }) ? ok(true as const) : err({ code: 'not_found' });
}

export async function getOwnContractorEvidenceCorrectionStatus(context: ExecutionContext, input: unknown, repository: ContractorDetailRequestRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const id = input && typeof input === 'object' && 'requestId' in input ? input.requestId : undefined;
  if (typeof id !== 'string' || !uuid.test(id)) return err({ code: 'invalid_input' });
  const status = await repository.readOwnCorrectionStatus(context, id);
  return status ? ok(status) : err({ code: 'not_found' });
}
