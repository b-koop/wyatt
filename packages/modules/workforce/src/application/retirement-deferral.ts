import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import { isDateOnly } from '../domain/employee-profile-status.ts';

interface PayrollDeferralTarget {
  readonly electionId: string;
  readonly effectivePayrollDate: string;
}

type TaxTreatment = 'pre_tax' | 'roth';

export interface RegisterRetirementDeferralTermsInput extends PayrollDeferralTarget {
  readonly maxRateBasisPoints: number;
  readonly taxTreatment: TaxTreatment;
  readonly policyReference: string;
}

export interface SubmitRetirementDeferralChangeInput extends PayrollDeferralTarget {
  readonly rateBasisPoints: number;
  readonly taxTreatment: TaxTreatment;
}

export interface RetirementDeferralChange extends SubmitRetirementDeferralChangeInput {
  readonly maxRateBasisPoints: number;
  readonly policyReference: string;
  readonly status: 'recorded';
}

export interface RetirementDeferralRepository {
  register(context: ExecutionContext, input: RegisterRetirementDeferralTermsInput): Promise<boolean>;
  submit(context: ExecutionContext, input: SubmitRetirementDeferralChangeInput): Promise<RetirementDeferralChange | undefined>;
  findOwn(context: ExecutionContext, input: PayrollDeferralTarget): Promise<RetirementDeferralChange | undefined>;
}

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function readTarget(input: unknown): PayrollDeferralTarget | undefined {
  if (!input || typeof input !== 'object') return undefined;
  const { electionId, effectivePayrollDate } = input as Record<string, unknown>;
  if (typeof electionId !== 'string' || !UUID.test(electionId) || typeof effectivePayrollDate !== 'string'
    || !isDateOnly(effectivePayrollDate) || effectivePayrollDate.startsWith('0000')) return undefined;
  return { electionId, effectivePayrollDate };
}

function isRate(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 10000;
}

function isTaxTreatment(value: unknown): value is TaxTreatment {
  return value === 'pre_tax' || value === 'roth';
}

export async function registerRetirementDeferralTerms(
  context: ExecutionContext,
  input: unknown,
  repository: RetirementDeferralRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.retirement_deferral.terms.register')) {
    return err({ code: 'forbidden' });
  }
  const target = readTarget(input);
  if (!target) return err({ code: 'invalid_input' });
  const { maxRateBasisPoints, taxTreatment, policyReference } = input as Record<string, unknown>;
  if (!isRate(maxRateBasisPoints) || !isTaxTreatment(taxTreatment) || typeof policyReference !== 'string'
    || !policyReference.trim() || policyReference.length > 2000 || policyReference.includes('\0')) {
    return err({ code: 'invalid_input' });
  }
  const registered = await repository.register(context, { ...target, maxRateBasisPoints, taxTreatment, policyReference: policyReference.trim() });
  return registered ? ok(true) : err({ code: 'conflict' });
}

export async function submitRetirementDeferralChange(
  context: ExecutionContext,
  input: unknown,
  repository: RetirementDeferralRepository,
): Promise<Result<RetirementDeferralChange>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const target = readTarget(input);
  if (!target) return err({ code: 'invalid_input' });
  const { rateBasisPoints, taxTreatment } = input as Record<string, unknown>;
  if (!isRate(rateBasisPoints) || !isTaxTreatment(taxTreatment)) return err({ code: 'invalid_input' });
  const recorded = await repository.submit(context, { ...target, rateBasisPoints, taxTreatment });
  return recorded ? ok(recorded) : err({ code: 'conflict' });
}

export async function getOwnRetirementDeferralChange(
  context: ExecutionContext,
  input: unknown,
  repository: RetirementDeferralRepository,
): Promise<Result<RetirementDeferralChange>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const target = readTarget(input);
  if (!target) return err({ code: 'invalid_input' });
  const recorded = await repository.findOwn(context, target);
  return recorded ? ok(recorded) : err({ code: 'not_found' });
}
