import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import { isReportDate } from './financial-report.ts';

type PayInput = {
  employeeReference: string;
  rateMinor: number;
  currency: string;
  compensationChangeReference: string | null;
};

export type ReviewPayrollInputsInput = {
  periodStart: string;
  periodEnd: string;
  approvedCompensation: readonly PayInput[];
  preparedInputs: readonly PayInput[];
};

type Field = 'rateMinor' | 'currency' | 'compensationChangeReference';
export type PayrollInputIssue =
  | { employeeReference: string; kind: 'missing_input' | 'missing_approved_compensation' }
  | { employeeReference: string; kind: 'inconsistent_input'; fields: Field[] };

export type PayrollInputReview = Pick<ReviewPayrollInputsInput, 'periodStart' | 'periodEnd'> & {
  status: 'ready_for_calculation' | 'needs_resolution';
  issues: readonly PayrollInputIssue[];
};

function isReference(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 200 && value.trim() === value && value !== '' && !value.includes('\0');
}

function readInputs(input: unknown) {
  if (!Array.isArray(input)) return undefined;
  const rows = new Map<string, PayInput>();
  for (const item of input) {
    if (!item || typeof item !== 'object') return undefined;
    const { employeeReference, rateMinor, currency, compensationChangeReference } = item;
    if (!isReference(employeeReference) || !Number.isSafeInteger(rateMinor) || rateMinor < 0
      || typeof currency !== 'string' || !/^[A-Z]{3}$/.test(currency)
      || (compensationChangeReference !== null && !isReference(compensationChangeReference))
      || rows.has(employeeReference)) return undefined;
    rows.set(employeeReference, { employeeReference, rateMinor, currency, compensationChangeReference });
  }
  return rows;
}

const reviewedFields: readonly Field[] = ['rateMinor', 'currency', 'compensationChangeReference'];

export async function reviewPayrollInputs(context: ExecutionContext, input: unknown): Promise<Result<PayrollInputReview>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('finance.payroll.inputs.review')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { periodStart, periodEnd, approvedCompensation, preparedInputs } = input as Record<string, unknown>;
  if (!isReportDate(periodStart) || !isReportDate(periodEnd) || periodEnd < periodStart) return err({ code: 'invalid_input' });
  const approved = readInputs(approvedCompensation);
  const prepared = readInputs(preparedInputs);
  if (!approved || !prepared) return err({ code: 'invalid_input' });

  const issues: PayrollInputIssue[] = [];
  for (const [employeeReference, expected] of approved) {
    const payInput = prepared.get(employeeReference);
    if (!payInput) {
      issues.push({ employeeReference, kind: 'missing_input' });
      continue;
    }
    const fields = reviewedFields.filter(field => payInput[field] !== expected[field]);
    if (fields.length > 0) issues.push({ employeeReference, kind: 'inconsistent_input', fields });
  }
  for (const employeeReference of prepared.keys()) {
    if (!approved.has(employeeReference)) issues.push({ employeeReference, kind: 'missing_approved_compensation' });
  }
  return ok({ periodStart, periodEnd, status: issues.length > 0 ? 'needs_resolution' : 'ready_for_calculation', issues });
}
