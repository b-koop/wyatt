import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';

export interface RegisterContractorTimeEngagementInput {
  readonly contractorPrincipalId: string;
  readonly reviewerPrincipalId: string;
  readonly startsOn: string;
  readonly endsOn: string;
}

export interface SubmitContractorTimeInput {
  readonly engagementId: string;
  readonly workDate: string;
  readonly minutes: number;
}

export interface RequestContractorTimeCorrectionInput extends SubmitContractorTimeInput {
  readonly reason: string;
}

export interface DecideContractorTimeCorrectionInput {
  readonly correctionId: string;
  readonly outcome: 'accepted' | 'needs_more_information';
  readonly reason: string;
}

export type ContractorTimeCorrection = RequestContractorTimeCorrectionInput & {
  readonly correctionId: string;
} & (
  | { readonly status: 'pending' }
  | { readonly status: DecideContractorTimeCorrectionInput['outcome']; readonly decisionReason: string }
);

export interface ContractorTimeRepository {
  register(context: ExecutionContext, input: RegisterContractorTimeEngagementInput): Promise<string>;
  submit(context: ExecutionContext, input: SubmitContractorTimeInput): Promise<boolean>;
  requestCorrection(context: ExecutionContext, input: RequestContractorTimeCorrectionInput): Promise<string | undefined>;
  decideCorrection(context: ExecutionContext, input: DecideContractorTimeCorrectionInput): Promise<boolean>;
  findOwnCorrection(context: ExecutionContext, correctionId: string): Promise<ContractorTimeCorrection | undefined>;
}

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function isDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isPrincipal(value: unknown): value is string {
  return typeof value === 'string' && value !== '' && value.trim() === value && !/[\u0000-\u001f\u007f]/.test(value);
}

function readTime(input: unknown): SubmitContractorTimeInput | undefined {
  if (!input || typeof input !== 'object') return undefined;
  const { engagementId, workDate, minutes } = input as Record<string, unknown>;
  if (typeof engagementId !== 'string' || !UUID.test(engagementId) || !isDate(workDate) ||
      typeof minutes !== 'number' || !Number.isInteger(minutes) || minutes < 1 || minutes > 1440) return undefined;
  return { engagementId, workDate, minutes };
}

function readReason(input: unknown): string | undefined {
  if (typeof input !== 'string' || !input.trim() || input.length > 2000 || input.includes('\0')) return undefined;
  return input.trim();
}

export async function registerContractorTimeEngagement(context: ExecutionContext, input: unknown, repository: ContractorTimeRepository): Promise<Result<string>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('timekeeping.contractor_time.engagement.register')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { contractorPrincipalId, reviewerPrincipalId, startsOn, endsOn } = input as Record<string, unknown>;
  if (!isPrincipal(contractorPrincipalId) || !isPrincipal(reviewerPrincipalId) ||
      contractorPrincipalId === reviewerPrincipalId || !isDate(startsOn) || !isDate(endsOn) || endsOn < startsOn) {
    return err({ code: 'invalid_input' });
  }
  return ok(await repository.register(context, { contractorPrincipalId, reviewerPrincipalId, startsOn, endsOn }));
}

export async function submitContractorTime(context: ExecutionContext, input: unknown, repository: ContractorTimeRepository): Promise<Result<true>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const time = readTime(input);
  if (!time) return err({ code: 'invalid_input' });
  return await repository.submit(context, time) ? ok(true) : err({ code: 'conflict' });
}

export async function requestContractorTimeCorrection(context: ExecutionContext, input: unknown, repository: ContractorTimeRepository): Promise<Result<ContractorTimeCorrection>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const time = readTime(input);
  const reason = readReason(input && typeof input === 'object' && 'reason' in input ? input.reason : undefined);
  if (!time || !reason) return err({ code: 'invalid_input' });
  const correctionId = await repository.requestCorrection(context, { ...time, reason });
  return correctionId ? ok({ ...time, reason, correctionId, status: 'pending' }) : err({ code: 'conflict' });
}

export async function decideContractorTimeCorrection(context: ExecutionContext, input: unknown, repository: ContractorTimeRepository): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('timekeeping.contractor_time.correction.review')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { correctionId, outcome, reason: value } = input as Record<string, unknown>;
  const reason = readReason(value);
  if (typeof correctionId !== 'string' || !UUID.test(correctionId) || !reason ||
    (outcome !== 'accepted' && outcome !== 'needs_more_information')) return err({ code: 'invalid_input' });
  return await repository.decideCorrection(context, { correctionId, outcome, reason }) ? ok(true) : err({ code: 'conflict' });
}

export async function getOwnContractorTimeCorrection(context: ExecutionContext, input: unknown, repository: ContractorTimeRepository): Promise<Result<ContractorTimeCorrection>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const correctionId = input && typeof input === 'object' && 'correctionId' in input ? input.correctionId : undefined;
  if (typeof correctionId !== 'string' || !UUID.test(correctionId)) return err({ code: 'invalid_input' });
  const correction = await repository.findOwnCorrection(context, correctionId);
  return correction ? ok(correction) : err({ code: 'not_found' });
}
