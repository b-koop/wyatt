import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { FinancialReport, FinancialReportSource, PrepareFinancialReportInput } from '../contracts.js';

export interface FinancialReportRepository {
  findAccountingSources(context: ExecutionContext, input: PrepareFinancialReportInput): Promise<FinancialReportSource[]>;
}

export function isReportDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value) || value.startsWith('0000-')) return false;
  const parsed = new Date(value);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export async function prepareFinancialReport(
  context: ExecutionContext,
  input: unknown,
  repository: FinancialReportRepository,
): Promise<Result<FinancialReport>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('finance.report.prepare')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { periodStart, periodEnd, currency } = input as Record<string, unknown>;
  if (!isReportDate(periodStart) || !isReportDate(periodEnd) || periodEnd < periodStart ||
      typeof currency !== 'string' || !/^[A-Z]{3}$/.test(currency)) return err({ code: 'invalid_input' });

  const selection = { periodStart, periodEnd, currency };
  const sources = context.principal.permissions.includes('finance.accounting.history.read')
    ? await repository.findAccountingSources(context, selection)
    : [];
  return ok({ ...selection, currencyBasis: 'recorded_currency', sources });
}
