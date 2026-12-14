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

const hazardTraining = {
  name: 'Complete chemical hazard communication training',
  instructions: 'Complete the site training with the safety trainer at initial assignment to the chemical storage area.',
};
const safetyInstructions = {
  name: 'Review site safety instructions',
  instructions: 'Use the site safety guide to locate safety data sheets and the procedure for reporting an exposure.',
};

Given('the employee is assigned to an area with hazardous chemicals; required training is outstanding', async ({ workforceScenario }) => {
  const fixture = await workforceScenario.prepareEmployeeOnboardingAccounts();
  const { onboarding, administrator, employee } = fixture;
  const startsOn = employee.now.toISOString().slice(0, 10);
  const preparer = { ...administrator, principal: { ...administrator.principal, permissions: ['onboarding.employee.prepare'] } };
  expect(await onboarding.prepareEmployeeOnboarding(preparer, {
    employeePrincipalId: employee.principal.id, startsOn, employmentApprovalReference: 'Approved chemical storage assignment',
    requiredActions: [{ ...hazardTraining, employeeCompletable: true }, safetyInstructions],
  })).toEqual({ ok: true, value: true });
  expect(await onboarding.getOwnEmployeeOnboardingProgress(employee, {})).toMatchObject({
    ok: true, value: { actions: [{ actionNumber: 1, name: hazardTraining.name, status: 'outstanding' }, {
      actionNumber: 2, name: safetyInstructions.name, status: 'outstanding',
    }] },
  });
  expect(await onboarding.getOwnEmployeeOnboardingInstructions(employee, {})).toEqual({
    ok: true, value: { startsOn, nextRequiredAction: hazardTraining },
  });
  plans.set(workforceScenario, fixture);
});

When('the employee completes the required training at the initial assignment', async ({ workforceScenario }) => {
  const { onboarding, administrator, employee } = planFor(workforceScenario);
  const action = { actionNumber: 1 };
  expect(await onboarding.completeOwnEmployeeOnboardingAction(administrator, action)).toEqual(conflict);
  expect(await onboarding.completeOwnEmployeeOnboardingAction(employee, action)).toEqual({ ok: true, value: true });
});

Then('the employee can identify the relevant safety instructions or remaining training', async ({ workforceScenario }) => {
  const { onboarding, employee } = planFor(workforceScenario);
  expect(await onboarding.getOwnEmployeeOnboardingProgress(employee, {})).toEqual({
    ok: true, value: { employeePrincipalId: employee.principal.id, actions: [
      { actionNumber: 1, name: hazardTraining.name, status: 'completed' },
      { actionNumber: 2, name: safetyInstructions.name, status: 'outstanding' },
    ] },
  });
  expect(await onboarding.getOwnEmployeeOnboardingInstructions(employee, {})).toEqual({
    ok: true, value: { startsOn: employee.now.toISOString().slice(0, 10), nextRequiredAction: safetyInstructions },
  });
});
