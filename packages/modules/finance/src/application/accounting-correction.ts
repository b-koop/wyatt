import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { AccountingEntryHistory, RecordAccountingCorrectionInput, RecordPostedAccountingEntryInput } from '../contracts.js';

export interface AccountingCorrectionRepository {
  recordOriginal(context: ExecutionContext, input: RecordPostedAccountingEntryInput): Promise<string | undefined>;
  recordCorrection(context: ExecutionContext, input: RecordAccountingCorrectionInput): Promise<boolean>;
  findHistory(context: ExecutionContext, entryId: string): Promise<AccountingEntryHistory | undefined>;
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && !/[\u0000-\u001f\u007f]/.test(value);
}

function isEntryId(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
}

function isAmount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

export async function recordPostedAccountingEntry(
  context: ExecutionContext,
  input: unknown,
  repository: AccountingCorrectionRepository,
): Promise<Result<string>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('finance.accounting.entry.record')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { ledgerReference, amountMinor, currency, approvalReference } = input as Record<string, unknown>;
  if (!isText(ledgerReference) || !isAmount(amountMinor) || typeof currency !== 'string' ||
      !/^[A-Z]{3}$/.test(currency) || !isText(approvalReference)) return err({ code: 'invalid_input' });
  const entryId = await repository.recordOriginal(context, {
    ledgerReference: ledgerReference.trim(), amountMinor, currency, approvalReference: approvalReference.trim(),
  });
  return entryId ? ok(entryId) : err({ code: 'conflict' });
}

export async function recordAccountingCorrection(
  context: ExecutionContext,
  input: unknown,
  repository: AccountingCorrectionRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('finance.accounting.correction.record')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { entryId, correctedAmountMinor, reason, policyReference, approvalReference } = input as Record<string, unknown>;
  if (!isEntryId(entryId) || !isAmount(correctedAmountMinor) || !isText(reason) ||
      !isText(policyReference) || !isText(approvalReference)) return err({ code: 'invalid_input' });
  const recorded = await repository.recordCorrection(context, {
    entryId, correctedAmountMinor, reason: reason.trim(),
    policyReference: policyReference.trim(), approvalReference: approvalReference.trim(),
  });
  return recorded ? ok(true) : err({ code: 'conflict' });
}

export async function getAccountingEntryHistory(
  context: ExecutionContext,
  input: unknown,
  repository: AccountingCorrectionRepository,
): Promise<Result<AccountingEntryHistory>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('finance.accounting.history.read')) {
    return err({ code: 'forbidden' });
  }
  const entryId = input && typeof input === 'object' && 'entryId' in input ? input.entryId : undefined;
  if (!isEntryId(entryId)) return err({ code: 'invalid_input' });
  const history = await repository.findHistory(context, entryId);
  return history ? ok(history) : err({ code: 'not_found' });
}
