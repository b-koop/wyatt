import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

type Fixture = Awaited<ReturnType<WorkforceScenario['prepareEmployeeOnboardingAccounts']>>;
const accounts = new WeakMap<WorkforceScenario, Fixture>();
const notFound = { ok: false, error: { code: 'not_found' } };
const received = { ok: true, value: { status: 'received', receivedAt: expect.any(Date) } };

function payrollAccounts(scenario: WorkforceScenario) {
  const fixture = accounts.get(scenario);
  if (!fixture) throw new Error('Expected payroll onboarding accounts');
  return fixture;
}

async function preparePayrollRequest(workforceScenario: WorkforceScenario) {
  const fixture = await workforceScenario.prepareEmployeeOnboardingAccounts();
  const { onboarding, employee, administrator } = fixture;
  const employeePrincipalId = employee.principal.id;
  const payrollAdmin = {
    ...administrator,
    principal: {
      ...administrator.principal,
      permissions: ['onboarding.employee.prepare', 'onboarding.employee.payroll.request'],
    },
  };
  expect(await onboarding.prepareEmployeeOnboarding(payrollAdmin, {
    employeePrincipalId,
    employmentApprovalReference: 'Employment approval HR-961',
    startsOn: '2027-01-11',
    requiredActions: [{ name: 'Submit payroll information', instructions: 'Use the payroll submission channel.' }],
  })).toEqual({ ok: true, value: true });
  expect(await onboarding.getOwnEmployeePayrollInformationStatus(employee, {})).toEqual(notFound);
  expect(await onboarding.submitOwnEmployeePayrollInformation(employee, { submissionReference: randomUUID() })).toEqual(notFound);
  expect(await onboarding.requestEmployeePayrollInformation(employee, { employeePrincipalId }))
    .toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await onboarding.requestEmployeePayrollInformation(payrollAdmin, { employeePrincipalId })).toEqual({ ok: true, value: true });
  expect(await onboarding.getOwnEmployeePayrollInformationStatus(employee, {}))
    .toEqual({ ok: true, value: { status: 'requested' } });
  accounts.set(workforceScenario, fixture);
  return fixture;
}

Given("the employer's payroll process requires information the employee has not submitted", async ({ workforceScenario }) => {
  await preparePayrollRequest(workforceScenario);
});

When('the employee submits the required payment information', async ({ workforceScenario }) => {
  const { onboarding, employee, administrator } = payrollAccounts(workforceScenario);
  const input = { submissionReference: randomUUID() };
  const elsewhere = { ...employee, organizationId: randomUUID() as ExecutionContext['organizationId'] };
  expect(await onboarding.submitOwnEmployeePayrollInformation(administrator, input)).toEqual(notFound);
  expect(await onboarding.submitOwnEmployeePayrollInformation(elsewhere, input)).toEqual(notFound);
  expect(await onboarding.submitOwnEmployeePayrollInformation(employee, { submissionReference: 'invalid-reference' }))
    .toEqual({ ok: false, error: { code: 'invalid_input' } });
  const result = await onboarding.submitOwnEmployeePayrollInformation(employee, input);
  expect(result).toEqual(received);
  expect(await onboarding.submitOwnEmployeePayrollInformation(employee, input)).toEqual(result);
  expect(await onboarding.submitOwnEmployeePayrollInformation(employee, { submissionReference: randomUUID() })).toEqual(notFound);
});

Then('the employee is told whether it was received or any applicable effective date', async ({ workforceScenario }) => {
  const { onboarding, employee, administrator } = payrollAccounts(workforceScenario);
  expect(await onboarding.getOwnEmployeePayrollInformationStatus(employee, {})).toEqual(received);
  expect(await onboarding.getOwnEmployeePayrollInformationStatus(administrator, {})).toEqual(notFound);
});

const changes = new WeakMap<WorkforceScenario, { submissionReference: string; originalReference: string; originalReceipt: unknown }>();

Given('the employee has already submitted payment information', async ({ workforceScenario }) => {
  const { onboarding, employee } = await preparePayrollRequest(workforceScenario);
  const submissionReference = randomUUID();
  expect(await onboarding.submitOwnEmployeePayrollInformationChange(employee, { submissionReference })).toEqual(notFound);
  const originalReference = randomUUID();
  const originalReceipt = await onboarding.submitOwnEmployeePayrollInformation(employee, { submissionReference: originalReference });
  expect(originalReceipt).toEqual(received);
  changes.set(workforceScenario, { submissionReference, originalReference, originalReceipt });
});

When('the employee changes the information', async ({ workforceScenario }) => {
  const { onboarding, employee, administrator } = payrollAccounts(workforceScenario);
  const change = changes.get(workforceScenario);
  if (!change) throw new Error("Expected a payroll information change reference");
  const input = { submissionReference: change.submissionReference };
  expect(await onboarding.getOwnEmployeePayrollInformationChangeReceipt(employee, input)).toEqual(notFound);
  expect(await onboarding.submitOwnEmployeePayrollInformationChange(administrator, input)).toEqual(notFound);
  expect(await onboarding.submitOwnEmployeePayrollInformationChange(employee, { submissionReference: change.originalReference }))
    .toEqual(notFound);
  const result = await onboarding.submitOwnEmployeePayrollInformationChange(employee, input);
  expect(result).toEqual(received);
  const later = { ...employee, now: new Date(employee.now.getTime() + 60000) };
  expect(await onboarding.submitOwnEmployeePayrollInformationChange(later, input)).toEqual(result);
});

Then('the employee is told whether the change was received or when it takes effect', async ({ workforceScenario }) => {
  const { onboarding, employee, administrator } = payrollAccounts(workforceScenario);
  const change = changes.get(workforceScenario);
  if (!change) throw new Error("Expected a payroll information change reference");
  const input = { submissionReference: change.submissionReference };
  expect(await onboarding.getOwnEmployeePayrollInformationChangeReceipt(employee, input)).toEqual(received);
  expect(await onboarding.getOwnEmployeePayrollInformationChangeReceipt(administrator, input)).toEqual(notFound);
  const elsewhere = { ...employee, organizationId: randomUUID() as ExecutionContext['organizationId'] };
  expect(await onboarding.getOwnEmployeePayrollInformationChangeReceipt(elsewhere, input)).toEqual(notFound);
  expect(await onboarding.getOwnEmployeePayrollInformationStatus(employee, {})).toEqual(change.originalReceipt);
});
