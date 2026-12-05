import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import { isDateOnly } from '../domain/employee-profile-status.ts';

export interface RecordRetirementWithholdingInput {
  readonly electionId: string;
  readonly effectivePayrollDate: string;
  readonly periodStart: string;
  readonly periodEnd: string;
  readonly payrollReference: string;
  readonly amountMinor: number;
  readonly segregationReadyAt: string;
}

export interface RecordRetirementDepositInput {
  readonly withholdingId: string;
  readonly depositReference: string;
  readonly depositedAt: string;
  readonly amountMinor: number;
}

export type RetirementContribution = Omit<RecordRetirementWithholdingInput, 'segregationReadyAt'> & {
  readonly withholdingId: string;
  readonly employeeProfileId: string;
  readonly withheldAt: Date;
  readonly segregationReadyAt: Date;
  readonly currency: 'USD';
} & (
  | { readonly status: 'pending_deposit' }
  | { readonly status: 'deposited'; readonly depositReference: string; readonly depositedAt: Date }
);

export interface RetirementDepositRepository {
  recordWithholding(context: ExecutionContext, input: RecordRetirementWithholdingInput): Promise<string | undefined>;
  recordDeposit(context: ExecutionContext, input: RecordRetirementDepositInput): Promise<boolean>;
  findContribution(context: ExecutionContext, withholdingId: string): Promise<RetirementContribution | undefined>;
}

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function isPayrollDate(value: unknown): value is string {
  return typeof value === 'string' && !value.startsWith('0000') && isDateOnly(value);
}

function readReference(value: unknown): string | undefined {
  if (typeof value !== 'string' || !value.trim() || value.length > 200 || /[\u0000-\u001f\u007f]/.test(value)) return undefined;
  return value.trim();
}

function isInstant(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value) || value.startsWith('0000')) return false;
  const instant = new Date(value);
  return Number.isFinite(instant.getTime()) && instant.toISOString() === value;
}

function isAmount(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= 2147483647;
}

export async function recordRetirementWithholding(
  context: ExecutionContext,
  input: unknown,
  repository: RetirementDepositRepository,
): Promise<Result<string>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.retirement_withholding.record')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { electionId, effectivePayrollDate, periodStart, periodEnd, payrollReference: reference,
    amountMinor, segregationReadyAt } = input as Record<string, unknown>;
  const payrollReference = readReference(reference);
  if (typeof electionId !== 'string' || !UUID.test(electionId) || !isPayrollDate(effectivePayrollDate)
    || !isPayrollDate(periodStart) || !isPayrollDate(periodEnd)
    || effectivePayrollDate < periodStart || effectivePayrollDate > periodEnd
    || !payrollReference || !isAmount(amountMinor) || !isInstant(segregationReadyAt)
    || segregationReadyAt < context.now.toISOString()) return err({ code: 'invalid_input' });
  const id = await repository.recordWithholding(context, {
    electionId, effectivePayrollDate, periodStart, periodEnd, payrollReference, amountMinor, segregationReadyAt,
  });
  return id ? ok(id) : err({ code: 'conflict' });
}

export async function recordRetirementDeposit(
  context: ExecutionContext,
  input: unknown,
  repository: RetirementDepositRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.retirement_deposit.record')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { withholdingId, depositReference: reference, depositedAt, amountMinor } = input as Record<string, unknown>;
  const depositReference = readReference(reference);
  if (typeof withholdingId !== 'string' || !UUID.test(withholdingId) || !depositReference || !isAmount(amountMinor)
    || !isInstant(depositedAt) || depositedAt > context.now.toISOString()) return err({ code: 'invalid_input' });
  const recorded = await repository.recordDeposit(context, { withholdingId, depositReference, depositedAt, amountMinor });
  return recorded ? ok(true) : err({ code: 'conflict' });
}

export async function getRetirementContribution(
  context: ExecutionContext,
  input: unknown,
  repository: RetirementDepositRepository,
): Promise<Result<RetirementContribution>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.retirement_deposit.read')) {
    return err({ code: 'forbidden' });
  }
  const id = input && typeof input === 'object' && 'withholdingId' in input ? input.withholdingId : undefined;
  if (typeof id !== 'string' || !UUID.test(id)) return err({ code: 'invalid_input' });
  const contribution = await repository.findContribution(context, id);
  return contribution ? ok(contribution) : err({ code: 'not_found' });
}
