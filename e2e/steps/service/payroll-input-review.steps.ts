import { expect } from '@playwright/test';
import type { FinanceScenario } from '../../support/finance-scenario';
import { Given, When, Then } from '../../support/fixtures';

const period = { periodStart: '2026-01-01', periodEnd: '2026-01-15' };
const approvedCompensation = [
  { employeeReference: 'EMP-17', rateMinor: 2600, currency: 'USD', compensationChangeReference: 'COMP-074' },
  { employeeReference: 'EMP-24', rateMinor: 3200, currency: 'USD', compensationChangeReference: null },
  { employeeReference: 'EMP-38', rateMinor: 2850, currency: 'USD', compensationChangeReference: null },
];
const preparedInputs = [
  { employeeReference: 'EMP-17', rateMinor: 2450, currency: 'USD', compensationChangeReference: null },
  { employeeReference: 'EMP-38', rateMinor: 2850, currency: 'USD', compensationChangeReference: null },
  { employeeReference: 'EMP-41', rateMinor: 2900, currency: 'USD', compensationChangeReference: null },
];
const results = new WeakMap<FinanceScenario, Awaited<ReturnType<FinanceScenario['reviewPayrollInputs']>>>();

Given('employee pay inputs plus approved compensation changes are available for a pay period', async ({ financeScenario }) => {
  await financeScenario.setUpPayrollReview();
});

When('an authorized payroll administrator reviews the inputs', async ({ financeScenario }) => {
  const input = { ...period, approvedCompensation, preparedInputs };
  expect(await financeScenario.reviewPayrollInputs(input, false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await financeScenario.reviewPayrollInputs({ ...input, preparedInputs: [...preparedInputs, ...preparedInputs] }))
    .toEqual({ ok: false, error: { code: 'invalid_input' } });
  results.set(financeScenario, await financeScenario.reviewPayrollInputs(input));
});

Then('missing or inconsistent items are visible for resolution before calculation', async ({ financeScenario }) => {
  expect(results.get(financeScenario)).toEqual({
    ok: true, value: { ...period, status: 'needs_resolution', issues: [
      { employeeReference: 'EMP-17', kind: 'inconsistent_input', fields: ['rateMinor', 'compensationChangeReference'] },
      { employeeReference: 'EMP-24', kind: 'missing_input' },
      { employeeReference: 'EMP-41', kind: 'missing_approved_compensation' },
    ] },
  });
  expect(await financeScenario.reviewPayrollInputs({ ...period, approvedCompensation, preparedInputs: approvedCompensation }))
    .toEqual({ ok: true, value: { ...period, status: 'ready_for_calculation', issues: [] } });
});
