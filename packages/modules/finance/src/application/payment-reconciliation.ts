import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { PaymentReconciliationResult, PaymentReconciliationSources, ReconciliationEntry } from '../contracts.js';

export interface PaymentReconciliationRepository {
  recordSources(context: ExecutionContext, input: PaymentReconciliationSources): Promise<string>;
  reconcile(context: ExecutionContext, id: string): Promise<boolean>;
  findReconciled(context: ExecutionContext, id: string): Promise<(PaymentReconciliationSources & { reconciledAt: Date }) | undefined>;
}

function isDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value) || value.startsWith('0000-')) return false;
  const parsed = new Date(value);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function readEntries(value: unknown, start: string, end: string): ReconciliationEntry[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const entries: ReconciliationEntry[] = [];
  const references = new Set<string>();
  for (const entry of value) {
    if (!entry || typeof entry !== 'object') return undefined;
    const { reference, date, currency, amountMinor } = entry;
    if (typeof reference !== 'string' || !reference.trim() || /[\u0000-\u001f\u007f]/.test(reference) ||
        !isDate(date) || date < start || date > end || typeof currency !== 'string' || !/^[A-Z]{3}$/.test(currency) ||
        typeof amountMinor !== 'number' || !Number.isSafeInteger(amountMinor) || amountMinor <= 0) return undefined;
    const normalized = reference.trim();
    if (references.has(normalized)) return undefined;
    references.add(normalized);
    entries.push({ reference: normalized, date, currency, amountMinor });
  }
  return entries;
}

function reconciliationId(input: unknown): string | undefined {
  const id = input && typeof input === 'object' && 'reconciliationId' in input ? input.reconciliationId : undefined;
  return typeof id === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id) ? id : undefined;
}

export async function recordPaymentReconciliationSources(
  context: ExecutionContext,
  input: unknown,
  repository: PaymentReconciliationRepository,
): Promise<Result<string>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('finance.reconciliation.sources.record')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { periodStart, periodEnd, payments, accounting } = input as Record<string, unknown>;
  if (!isDate(periodStart) || !isDate(periodEnd) || periodStart > periodEnd) return err({ code: 'invalid_input' });
  const paymentEntries = readEntries(payments, periodStart, periodEnd);
  const accountingEntries = readEntries(accounting, periodStart, periodEnd);
  if (!paymentEntries || !accountingEntries || paymentEntries.length + accountingEntries.length === 0) {
    return err({ code: 'invalid_input' });
  }
  return ok(await repository.recordSources(context, { periodStart, periodEnd, payments: paymentEntries, accounting: accountingEntries }));
}

export async function reconcilePaymentRecords(
  context: ExecutionContext,
  input: unknown,
  repository: PaymentReconciliationRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('finance.reconciliation.perform')) {
    return err({ code: 'forbidden' });
  }
  const id = reconciliationId(input);
  if (!id) return err({ code: 'invalid_input' });
  return await repository.reconcile(context, id) ? ok(true) : err({ code: 'conflict' });
}

export async function getPaymentReconciliation(
  context: ExecutionContext,
  input: unknown,
  repository: PaymentReconciliationRepository,
): Promise<Result<PaymentReconciliationResult>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('finance.reconciliation.read')) {
    return err({ code: 'forbidden' });
  }
  const id = reconciliationId(input);
  if (!id) return err({ code: 'invalid_input' });
  const sources = await repository.findReconciled(context, id);
  if (!sources) return err({ code: 'not_found' });

  const { periodStart, periodEnd, reconciledAt, payments, accounting } = sources;
  const unmatchedPayments: ReconciliationEntry[] = [];
  const unmatchedAccounting = new Map(accounting.map(entry => [entry.reference, entry]));
  const matched: { payment: ReconciliationEntry; accounting: ReconciliationEntry }[] = [];
  for (const payment of payments) {
    const entry = unmatchedAccounting.get(payment.reference);
    if (entry && entry.amountMinor === payment.amountMinor && entry.currency === payment.currency) {
      matched.push({ payment, accounting: entry });
      unmatchedAccounting.delete(payment.reference);
    } else {
      unmatchedPayments.push(payment);
    }
  }
  return ok({ periodStart, periodEnd, reconciledAt, matched, unmatchedPayments, unmatchedAccounting: [...unmatchedAccounting.values()] });
}
