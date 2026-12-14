import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';

export interface OpenRetirementContributionDiscrepancyInput {
  readonly withholdingId: string;
  readonly observedAmountMinor: number | null;
  readonly observationReference: string;
  readonly investigatorPrincipalId: string;
}

export interface RetirementContributionCorrectionStatus {
  readonly withholdingId: string;
  readonly status: 'investigation_pending' | 'correction_confirmed';
}

export interface RetirementContributionDiscrepancy extends OpenRetirementContributionDiscrepancyInput, RetirementContributionCorrectionStatus {
  readonly expectedAmountMinor: number;
  readonly confirmedDepositReference?: string;
}

export interface RetirementContributionReconciliationRepository {
  open(context: ExecutionContext, input: OpenRetirementContributionDiscrepancyInput): Promise<boolean>;
  confirm(context: ExecutionContext, withholdingId: string): Promise<boolean>;
  findForPayroll(context: ExecutionContext, withholdingId: string): Promise<RetirementContributionDiscrepancy | undefined>;
  findOwn(context: ExecutionContext, withholdingId: string): Promise<RetirementContributionCorrectionStatus | undefined>;
}

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const RECONCILE_PERMISSION = 'workforce.retirement_deposit.reconcile';

function readId(input: unknown): string | undefined {
  const id = input && typeof input === 'object' && 'withholdingId' in input ? input.withholdingId : undefined;
  return typeof id === 'string' && UUID.test(id) ? id : undefined;
}

function readLabel(value: unknown): string | undefined {
  if (typeof value !== 'string' || !value.trim() || value.length > 200 || /[\u0000-\u001f\u007f]/.test(value)) return undefined;
  return value.trim();
}

export async function openRetirementContributionDiscrepancy(
  context: ExecutionContext,
  input: unknown,
  repository: RetirementContributionReconciliationRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes(RECONCILE_PERMISSION)) {
    return err({ code: 'forbidden' });
  }
  const withholdingId = readId(input);
  if (!withholdingId) return err({ code: 'invalid_input' });
  const { observedAmountMinor, observationReference: reference, investigatorPrincipalId: investigator } = input as Record<string, unknown>;
  const observationReference = readLabel(reference);
  const investigatorPrincipalId = readLabel(investigator);
  if (!observationReference || !investigatorPrincipalId || (observedAmountMinor !== null
    && (typeof observedAmountMinor !== 'number' || !Number.isInteger(observedAmountMinor)
      || observedAmountMinor < 0 || observedAmountMinor > 2147483647))) return err({ code: 'invalid_input' });

  const opened = await repository.open(context, { withholdingId, observedAmountMinor, observationReference, investigatorPrincipalId });
  return opened ? ok(true) : err({ code: 'conflict' });
}

export async function confirmRetirementContributionCorrection(
  context: ExecutionContext,
  input: unknown,
  repository: RetirementContributionReconciliationRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes(RECONCILE_PERMISSION)) {
    return err({ code: 'forbidden' });
  }
  const id = readId(input);
  if (!id) return err({ code: 'invalid_input' });
  const confirmed = await repository.confirm(context, id);
  return confirmed ? ok(true) : err({ code: 'conflict' });
}

export async function getRetirementContributionDiscrepancy(
  context: ExecutionContext,
  input: unknown,
  repository: RetirementContributionReconciliationRepository,
): Promise<Result<RetirementContributionDiscrepancy>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes(RECONCILE_PERMISSION)) {
    return err({ code: 'forbidden' });
  }
  const id = readId(input);
  if (!id) return err({ code: 'invalid_input' });
  const discrepancy = await repository.findForPayroll(context, id);
  return discrepancy ? ok(discrepancy) : err({ code: 'not_found' });
}

export async function getOwnRetirementContributionCorrection(
  context: ExecutionContext,
  input: unknown,
  repository: RetirementContributionReconciliationRepository,
): Promise<Result<RetirementContributionCorrectionStatus>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const id = readId(input);
  if (!id) return err({ code: 'invalid_input' });
  const status = await repository.findOwn(context, id);
  return status ? ok(status) : err({ code: 'not_found' });
}
