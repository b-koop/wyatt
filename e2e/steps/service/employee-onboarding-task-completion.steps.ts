import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const first = { name: 'Review the site guide', instructions: 'Read the site introduction.' };
const second = { name: 'Verify equipment readiness', instructions: 'The administrator confirms the equipment.' };
const conflict = { ok: false, error: { code: 'conflict' } };
type Fixture = Awaited<ReturnType<WorkforceScenario['prepareEmployeeOnboardingAccounts']>>;
const plans = new WeakMap<WorkforceScenario, Fixture>();

function planFor(scenario: WorkforceScenario) {
  const plan = plans.get(scenario);
  if (!plan) throw new Error('Expected employee onboarding instructions');
  return plan;
}

Given('an employee has received onboarding instructions', async ({ workforceScenario }) => {
  const fixture = await workforceScenario.prepareEmployeeOnboardingAccounts();
  const { onboarding, administrator, employee } = fixture;
  const preparer = { ...administrator, principal: { ...administrator.principal, permissions: ['onboarding.employee.prepare'] } };
  expect(await onboarding.prepareEmployeeOnboarding(preparer, {
    employeePrincipalId: employee.principal.id, startsOn: '2027-01-11', employmentApprovalReference: 'Employment approval HR-849',
    requiredActions: [{ ...first, employeeCompletable: true }, second],
  })).toEqual({ ok: true, value: true });
  expect(await onboarding.getOwnEmployeeOnboardingInstructions(employee, {})).toMatchObject({
    ok: true, value: { nextRequiredAction: first },
  });
  plans.set(workforceScenario, fixture);
});

When('the employee completes the tasks assigned for their role', async ({ workforceScenario }) => {
  const { onboarding, administrator, employee } = planFor(workforceScenario);
  expect(await onboarding.completeOwnEmployeeOnboardingAction(administrator, { actionNumber: 1 })).toEqual(conflict);
  expect(await onboarding.completeOwnEmployeeOnboardingAction({
    ...employee, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, { actionNumber: 1 })).toEqual(conflict);
  expect(await onboarding.completeOwnEmployeeOnboardingAction(employee, { actionNumber: 2 })).toEqual(conflict);
  expect(await onboarding.completeOwnEmployeeOnboardingAction(employee, { actionNumber: 1 })).toEqual({ ok: true, value: true });
});

Then('the employee, responsible administrator, or other authorized users can see completed tasks marked complete; only remaining required tasks appear outstanding', async ({ workforceScenario }) => {
  const { onboarding, administrator, employee } = planFor(workforceScenario);
  const employeePrincipalId = employee.principal.id;
  const expected = { ok: true, value: { employeePrincipalId, actions: [
    { actionNumber: 1, name: first.name, status: 'completed' },
    { actionNumber: 2, name: second.name, status: 'outstanding' },
  ] } };
  const reader = { ...administrator, principal: { ...administrator.principal, permissions: ['onboarding.employee.progress.read'] } };
  expect(await onboarding.getOwnEmployeeOnboardingProgress(employee, {})).toEqual(expected);
  expect(await onboarding.getEmployeeOnboardingProgress(reader, { employeePrincipalId })).toEqual(expected);
  expect(await onboarding.getOwnEmployeeOnboardingInstructions(employee, {})).toMatchObject({
    ok: true, value: { nextRequiredAction: second },
  });
});
