import { expect } from '@playwright/test';
import type { FinanceScenario } from '../../support/finance-scenario';
import { Given, When, Then } from '../../support/fixtures';

const baseline = {
  employeeReference: 'EMP-21', socialSecurityWagesMinor: 3000000, socialSecurityTipsMinor: 200000,
  socialSecurityTaxMinor: 198400, medicareWagesAndTipsMinor: 3200000, medicareTaxMinor: 46400,
};
const records = [
  baseline,
  { ...baseline, employeeReference: 'EMP-22', medicareWagesAndTipsMinor: 3199999 },
  { ...baseline, employeeReference: 'EMP-23', socialSecurityWagesMinor: 0, socialSecurityTipsMinor: 0, medicareWagesAndTipsMinor: 0 },
];
const results = new WeakMap<FinanceScenario, Awaited<ReturnType<FinanceScenario['reviewUsWageReporting']>>>();

Given('an employer has U.S. payroll reporting duties for tax year {int}', async ({ financeScenario }, taxYear: number) => {
  expect(taxYear).toBe(2025);
  await financeScenario.setUpWageReportingReview();
});

When('an authorized administrator reviews the reporting records', async ({ financeScenario }) => {
  const input = { taxYear: 2025, payrollServiceUsed: true, records };
  expect(await financeScenario.reviewUsWageReporting(input, false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await financeScenario.reviewUsWageReporting({ ...input, taxYear: 2026 })).toEqual({ ok: false, error: { code: 'invalid_input' } });
  results.set(financeScenario, await financeScenario.reviewUsWageReporting(input));
});

Then('the employer applies the relevant current-year IRS instructions', async ({ financeScenario }) => {
  expect(results.get(financeScenario)).toMatchObject({
    ok: true, value: {
      taxYear: 2025, instructionsUrl: 'https://www.irs.gov/pub/irs-prior/iw2w3--2025.pdf',
      standardFilingDueOn: '2026-02-02', issues: [
        { employeeReference: 'EMP-22', code: 'medicare_wages_below_social_security_total' },
        { employeeReference: 'EMP-23', code: 'social_security_tax_without_wages_or_tips' },
        { employeeReference: 'EMP-23', code: 'medicare_tax_without_wages_or_tips' },
      ],
    },
  });
});

Then("a payroll service does not by itself remove the employer's duties", async ({ financeScenario }) => {
  expect(results.get(financeScenario)).toMatchObject({
    ok: true, value: { payrollServiceUsed: true, employerResponsibilities: 'retain_reporting_oversight' },
  });
  expect(await financeScenario.reviewUsWageReporting({ taxYear: 2025, payrollServiceUsed: false, records: [baseline] })).toMatchObject({
    ok: true, value: { payrollServiceUsed: false, employerResponsibilities: 'retain_reporting_oversight', issues: [] },
  });
});
