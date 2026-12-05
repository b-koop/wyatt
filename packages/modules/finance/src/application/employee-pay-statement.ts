import { err, ok, type ExecutionContext } from '@wyatt/kernel';
import { isReportDate } from './financial-report.ts';

type PayLine = { label: string; amountMinor: number };
export type EmployeePayStatement = {
  payrollId: string;
  periodStart: string;
  periodEnd: string;
  currency: string;
  earnings: readonly PayLine[];
  deductions: readonly PayLine[];
  netPayMinor: number;
  employerDetails?: string;
};
export type PublishEmployeePayStatementInput = EmployeePayStatement & { employeePrincipalId: string };

export interface EmployeePayStatementRepository {
  publish(context: ExecutionContext, input: PublishEmployeePayStatementInput): Promise<boolean>;
  readOwn(context: ExecutionContext, payrollId: string): Promise<EmployeePayStatement | undefined>;
}

function fields(value: unknown) {
  return value && typeof value === 'object' ? value as Record<string, unknown> : {};
}

function readId(value: unknown) {
  return typeof value === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value) ? value : undefined;
}

function text(value: unknown, max: number) {
  return typeof value === 'string' && value.length <= max && !value.includes('\0') ? value.trim() || undefined : undefined;
}

function minorAmount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function readLines(value: unknown) {
  if (!Array.isArray(value)) return undefined;
  const lines: PayLine[] = [];
  for (const raw of value) {
    const { label: rawLabel, amountMinor } = fields(raw);
    const label = text(rawLabel, 200);
    if (!label || !minorAmount(amountMinor)) return undefined;
    lines.push({ label, amountMinor });
  }
  return lines;
}

function total(lines: readonly PayLine[]) {
  return lines.reduce((sum, line) => sum + BigInt(line.amountMinor), 0n);
}

export async function publishEmployeePayStatement(context: ExecutionContext, input: unknown, repository: EmployeePayStatementRepository) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('finance.payroll.statement.publish')) {
    return err({ code: 'forbidden' });
  }
  const data = fields(input);
  const payrollId = readId(data.payrollId);
  const employeePrincipalId = text(data.employeePrincipalId, 200);
  const { periodStart, periodEnd, currency, netPayMinor } = data;
  const earnings = readLines(data.earnings);
  const deductions = readLines(data.deductions);
  const employerDetails = text(data.employerDetails, 1000);
  if (!payrollId || !employeePrincipalId || !isReportDate(periodStart) || !isReportDate(periodEnd) || periodEnd < periodStart
    || typeof currency !== 'string' || !/^[A-Z]{3}$/.test(currency) || !earnings?.length || !deductions
    || !minorAmount(netPayMinor) || total(earnings) - total(deductions) !== BigInt(netPayMinor)
    || (data.employerDetails !== undefined && !employerDetails)) return err({ code: 'invalid_input' });
  return await repository.publish(context, { payrollId, employeePrincipalId, periodStart, periodEnd, currency, earnings, deductions, netPayMinor, employerDetails })
    ? ok(true as const) : err({ code: 'conflict' });
}

export async function getOwnEmployeePayStatement(context: ExecutionContext, input: unknown, repository: EmployeePayStatementRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const payrollId = readId(fields(input).payrollId);
  if (!payrollId) return err({ code: 'invalid_input' });
  const statement = await repository.readOwn(context, payrollId);
  return statement ? ok(statement) : err({ code: 'not_found' });
}
