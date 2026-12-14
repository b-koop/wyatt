import { err, ok, type ExecutionContext } from '@wyatt/kernel';

export type ConfirmUsWageStatementCorrectionInput = {
  correctionId: string;
  taxYear: 2025;
  filedStatementReference: string;
  previouslyReportedMinor: number;
  correctedMinor: number;
};
export type UsWageStatementCorrectionId = { correctionId: string };
export type RecordUsWageStatementCorrectionFilingInput = UsWageStatementCorrectionId & { filingReference: string };
export type UsWageStatementCorrection = ConfirmUsWageStatementCorrectionInput & {
  form: 'W-2c';
  box: 1;
  instructionsUrl: string;
  confirmation: { principalId: string; at: Date };
  approval: { principalId: string; at: Date } | null;
  filing: { principalId: string; at: Date; reference: string } | null;
};

export interface UsWageStatementCorrectionRepository {
  confirm(context: ExecutionContext, input: ConfirmUsWageStatementCorrectionInput): Promise<boolean>;
  approve(context: ExecutionContext, correctionId: string): Promise<boolean>;
  recordFiling(context: ExecutionContext, input: RecordUsWageStatementCorrectionFilingInput): Promise<boolean>;
  read(context: ExecutionContext, correctionId: string): Promise<UsWageStatementCorrection | undefined>;
}

function fields(input: unknown) {
  return input && typeof input === 'object' ? input as Record<string, unknown> : {};
}

function readId(input: unknown) {
  const id = fields(input).correctionId;
  return typeof id === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id) ? id : undefined;
}

function readReference(value: unknown) {
  return typeof value === 'string' && value.length <= 200 && !value.includes('\0') ? value.trim() || undefined : undefined;
}

function isMinorAmount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function can(context: ExecutionContext, permission: string) {
  return context.principal.kind === 'user' && context.principal.permissions.includes(`finance.payroll.wage_correction.${permission}`);
}

export async function confirmUsWageStatementCorrection(context: ExecutionContext, input: unknown, repository: UsWageStatementCorrectionRepository) {
  if (!can(context, 'file')) return err({ code: 'forbidden' });
  const correctionId = readId(input);
  const data = fields(input);
  const { taxYear, previouslyReportedMinor, correctedMinor } = data;
  const filedStatementReference = readReference(data.filedStatementReference);
  if (!correctionId || taxYear !== 2025 || !filedStatementReference || !isMinorAmount(previouslyReportedMinor)
    || !isMinorAmount(correctedMinor) || previouslyReportedMinor === correctedMinor) return err({ code: 'invalid_input' });
  return await repository.confirm(context, { correctionId, taxYear, filedStatementReference, previouslyReportedMinor, correctedMinor })
    ? ok(true as const) : err({ code: 'conflict' });
}

export async function approveUsWageStatementCorrection(context: ExecutionContext, input: unknown, repository: UsWageStatementCorrectionRepository) {
  if (!can(context, 'approve')) return err({ code: 'forbidden' });
  const correctionId = readId(input);
  if (!correctionId) return err({ code: 'invalid_input' });
  return await repository.approve(context, correctionId) ? ok(true as const) : err({ code: 'conflict' });
}

export async function recordUsWageStatementCorrectionFiling(context: ExecutionContext, input: unknown, repository: UsWageStatementCorrectionRepository) {
  if (!can(context, 'file')) return err({ code: 'forbidden' });
  const correctionId = readId(input);
  const filingReference = readReference(fields(input).filingReference);
  if (!correctionId || !filingReference) return err({ code: 'invalid_input' });
  return await repository.recordFiling(context, { correctionId, filingReference }) ? ok(true as const) : err({ code: 'conflict' });
}

export async function getUsWageStatementCorrection(context: ExecutionContext, input: unknown, repository: UsWageStatementCorrectionRepository) {
  if (!can(context, 'read')) return err({ code: 'forbidden' });
  const correctionId = readId(input);
  if (!correctionId) return err({ code: 'invalid_input' });
  const correction = await repository.read(context, correctionId);
  return correction ? ok(correction) : err({ code: 'not_found' });
}
