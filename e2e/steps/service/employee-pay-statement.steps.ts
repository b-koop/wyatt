import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

type Accounts = Awaited<ReturnType<WorkforceScenario['prepareEmployeePayStatementAccounts']>>;
const statements = new WeakMap<WorkforceScenario, Accounts & { payrollId: string }>();
const reads = new WeakMap<WorkforceScenario, Awaited<ReturnType<Accounts['finance']['getOwnEmployeePayStatement']>>>();
const statement = {
  periodStart: '2026-01-01', periodEnd: '2026-01-15', currency: 'USD',
  earnings: [{ label: 'Regular pay', amountMinor: 180000 }, { label: 'Overtime', amountMinor: 24000 }],
  deductions: [{ label: 'Tax withholding', amountMinor: 35000 }, { label: 'Health plan', amountMinor: 8000 }],
  netPayMinor: 161000,
};
const employerDetails = 'Regular pay and overtime are shown separately. Contact Payroll Operations with questions.';
const conflict = { ok: false, error: { code: 'conflict' } };
const notFound = { ok: false, error: { code: 'not_found' } };

function statementFor(scenario: WorkforceScenario) {
  const fixture = statements.get(scenario);
  if (!fixture) throw new Error('Expected a published pay statement');
  return fixture;
}

Given('an employee has a completed payroll period', async ({ workforceScenario }) => {
  const fixture = await workforceScenario.prepareEmployeePayStatementAccounts();
  const { finance, employee, administrator } = fixture;
  const publisher = {
    ...administrator, principal: {
      ...administrator.principal, permissions: ['finance.payroll.results.review', 'finance.payroll.payment.observe', 'finance.payroll.statement.publish'],
    },
  };
  const approver = {
    ...administrator, principal: {
      ...administrator.principal, id: randomUUID() as ExecutionContext['principal']['id'], permissions: ['finance.payroll.results.decide'],
    },
  };
  const payrollId = randomUUID();
  const input = { payrollId, employeePrincipalId: employee.principal.id, ...statement, employerDetails };
  expect(await finance.recordPayrollResultReview(publisher, { payrollId, resultReference: 'Reviewed January payroll' }))
    .toEqual({ ok: true, value: true });
  expect(await finance.decidePayrollResult(approver, { payrollId, decision: 'approved' })).toEqual({ ok: true, value: true });
  expect(await finance.publishEmployeePayStatement(publisher, input)).toEqual(conflict);
  expect(await finance.recordPayrollPaymentObservation(publisher, { payrollId, outcome: 'completed', sourceReference: 'January provider confirmation' }))
    .toEqual({ ok: true, value: true });
  expect(await finance.publishEmployeePayStatement(employee, input)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await finance.publishEmployeePayStatement(publisher, { ...input, netPayMinor: 160000 }))
    .toEqual({ ok: false, error: { code: 'invalid_input' } });
  expect(await finance.publishEmployeePayStatement(publisher, input)).toEqual({ ok: true, value: true });
  expect(await finance.publishEmployeePayStatement(publisher, input)).toEqual({ ok: true, value: true });
  expect(await finance.publishEmployeePayStatement(publisher, { ...input, employerDetails: 'Later replacement' })).toEqual(conflict);
  statements.set(workforceScenario, { ...fixture, payrollId });
});

When('the employee reviews the available pay statement', async ({ workforceScenario }) => {
  const { finance, employee, administrator, payrollId } = statementFor(workforceScenario);
  expect(await finance.getOwnEmployeePayStatement(administrator, { payrollId })).toEqual(notFound);
  expect(await finance.getOwnEmployeePayStatement({
    ...employee, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, { payrollId })).toEqual(notFound);
  reads.set(workforceScenario, await finance.getOwnEmployeePayStatement(employee, { payrollId }));
});

Then('the employee can compare listed earnings, deductions, plus net pay', async ({ workforceScenario }) => {
  const { payrollId } = statementFor(workforceScenario);
  expect(reads.get(workforceScenario)).toMatchObject({ ok: true, value: { payrollId, ...statement } });
});

Then("the employer's process determines which statement details are available", async ({ workforceScenario }) => {
  expect(reads.get(workforceScenario)).toMatchObject({ ok: true, value: { employerDetails } });
});
