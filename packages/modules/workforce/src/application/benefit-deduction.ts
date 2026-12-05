import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import { isDateOnly } from '../domain/employee-profile-status.ts';

export interface AuthorizeBenefitDeductionInput {
  readonly electionId: string;
  readonly effectiveOn: string;
  readonly amountMinor: number;
  readonly currency: string;
}

export interface ApplyBenefitDeductionInput {
  readonly instructionId: string;
  readonly periodStart: string;
  readonly periodEnd: string;
}

export type BenefitDeductionResult = ApplyBenefitDeductionInput & AuthorizeBenefitDeductionInput & (
  | { readonly outcome: 'applied'; readonly appliedAmountMinor: number }
  | { readonly outcome: 'held'; readonly holdReason: 'instruction_not_effective' }
);

export type BenefitDeductionHold = ApplyBenefitDeductionInput & {
  readonly electionId: string;
  readonly effectiveOn: string;
  readonly ownerPrincipalId: string;
  readonly reason: 'instruction_not_effective';
  readonly nextAction: 'review_effective_date';
};

export interface BenefitDeductionRepository {
  authorize(context: ExecutionContext, input: AuthorizeBenefitDeductionInput): Promise<string | undefined>;
  apply(context: ExecutionContext, input: ApplyBenefitDeductionInput): Promise<BenefitDeductionResult | undefined>;
  listOwnHolds(context: ExecutionContext): Promise<BenefitDeductionHold[]>;
  findResult(context: ExecutionContext, input: ApplyBenefitDeductionInput): Promise<BenefitDeductionResult | undefined>;
}

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function isPayrollDate(value: unknown): value is string {
  return typeof value === 'string' && !value.startsWith('0000') && isDateOnly(value);
}

function readPeriodTarget(input: unknown): ApplyBenefitDeductionInput | undefined {
  if (!input || typeof input !== 'object') return undefined;
  const { instructionId, periodStart, periodEnd } = input as Record<string, unknown>;
  if (typeof instructionId !== 'string' || !UUID.test(instructionId) || !isPayrollDate(periodStart)
    || !isPayrollDate(periodEnd) || periodEnd < periodStart) return undefined;
  return { instructionId, periodStart, periodEnd };
}

export async function authorizeBenefitDeduction(
  context: ExecutionContext,
  input: unknown,
  repository: BenefitDeductionRepository,
): Promise<Result<string>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.benefit_deduction.authorize')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { electionId, effectiveOn, amountMinor, currency } = input as Record<string, unknown>;
  if (typeof electionId !== 'string' || !UUID.test(electionId) || !isPayrollDate(effectiveOn)
    || typeof amountMinor !== 'number' || !Number.isInteger(amountMinor) || amountMinor < 1 || amountMinor > 2147483647
    || typeof currency !== 'string' || !/^[A-Z]{3}$/.test(currency)) return err({ code: 'invalid_input' });
  const id = await repository.authorize(context, { electionId, effectiveOn, amountMinor, currency });
  return id ? ok(id) : err({ code: 'conflict' });
}

export async function applyBenefitDeduction(
  context: ExecutionContext,
  input: unknown,
  repository: BenefitDeductionRepository,
): Promise<Result<BenefitDeductionResult>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.benefit_deduction.apply')) {
    return err({ code: 'forbidden' });
  }
  const target = readPeriodTarget(input);
  if (!target) return err({ code: 'invalid_input' });
  const result = await repository.apply(context, target);
  return result ? ok(result) : err({ code: 'conflict' });
}

export async function getBenefitDeductionResult(
  context: ExecutionContext,
  input: unknown,
  repository: BenefitDeductionRepository,
): Promise<Result<BenefitDeductionResult>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.benefit_deduction.read')) {
    return err({ code: 'forbidden' });
  }
  const target = readPeriodTarget(input);
  if (!target) return err({ code: 'invalid_input' });
  const result = await repository.findResult(context, target);
  return result ? ok(result) : err({ code: 'not_found' });
}

export async function listOwnBenefitDeductionHolds(
  context: ExecutionContext,
  repository: BenefitDeductionRepository,
): Promise<Result<BenefitDeductionHold[]>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.benefit_deduction.authorize')) {
    return err({ code: 'forbidden' });
  }
  return ok(await repository.listOwnHolds(context));
}
