import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';

type WageRecord = {
  employeeReference: string;
  socialSecurityWagesMinor: number;
  socialSecurityTipsMinor: number;
  socialSecurityTaxMinor: number;
  medicareWagesAndTipsMinor: number;
  medicareTaxMinor: number;
};

export type ReviewUsWageReportingInput = {
  taxYear: number;
  payrollServiceUsed: boolean;
  records: readonly WageRecord[];
};

type WageIssue = {
  employeeReference: string;
  code: 'medicare_wages_below_social_security_total' | 'social_security_tax_without_wages_or_tips' | 'medicare_tax_without_wages_or_tips';
};

export type UsWageReportingReview = {
  taxYear: 2025;
  instructionsUrl: string;
  standardFilingDueOn: string;
  payrollServiceUsed: boolean;
  employerResponsibilities: 'retain_reporting_oversight';
  issues: readonly WageIssue[];
};

const amountFields = [
  'socialSecurityWagesMinor', 'socialSecurityTipsMinor', 'socialSecurityTaxMinor',
  'medicareWagesAndTipsMinor', 'medicareTaxMinor',
] as const;

function isWageRecord(record: unknown): record is WageRecord {
  if (!record || typeof record !== 'object') return false;
  const row = record as Record<string, unknown>;
  const reference = row.employeeReference;
  return typeof reference === 'string' && reference.length <= 200 && reference.trim() !== '' && !reference.includes('\0')
    && amountFields.every(field => {
      const amount = row[field];
      return typeof amount === 'number' && Number.isSafeInteger(amount) && amount >= 0;
    });
}

export async function reviewUsWageReporting(context: ExecutionContext, input: unknown): Promise<Result<UsWageReportingReview>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('finance.payroll.us_wage_reporting.review')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { taxYear, payrollServiceUsed, records } = input as Record<string, unknown>;
  if (taxYear !== 2025 || typeof payrollServiceUsed !== 'boolean' || !Array.isArray(records) || records.length === 0) return err({ code: 'invalid_input' });

  const issues: WageIssue[] = [];
  const employees = new Set<string>();
  for (const record of records) {
    if (!isWageRecord(record)) return err({ code: 'invalid_input' });
    const employeeReference = record.employeeReference.trim();
    if (employees.has(employeeReference)) return err({ code: 'invalid_input' });
    employees.add(employeeReference);
    const socialSecurityTotal = BigInt(record.socialSecurityWagesMinor) + BigInt(record.socialSecurityTipsMinor);
    if (BigInt(record.medicareWagesAndTipsMinor) < socialSecurityTotal) {
      issues.push({ employeeReference, code: 'medicare_wages_below_social_security_total' });
    }
    if (record.socialSecurityTaxMinor > 0 && socialSecurityTotal === 0n) {
      issues.push({ employeeReference, code: 'social_security_tax_without_wages_or_tips' });
    }
    if (record.medicareTaxMinor > 0 && record.medicareWagesAndTipsMinor === 0) {
      issues.push({ employeeReference, code: 'medicare_tax_without_wages_or_tips' });
    }
  }

  return ok({
    taxYear, instructionsUrl: 'https://www.irs.gov/pub/irs-prior/iw2w3--2025.pdf',
    standardFilingDueOn: '2026-02-02', payrollServiceUsed, employerResponsibilities: 'retain_reporting_oversight', issues,
  });
}
