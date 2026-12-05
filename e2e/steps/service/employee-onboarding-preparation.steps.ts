import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const startsOn = '2027-01-11';
const nextRequiredAction = { name: 'Review site introduction', instructions: 'Read the site guide before your first shift.' };
const subsequentAction = { name: 'Confirm arrival', instructions: 'Check in with the site coordinator on your first day.' };
const notFound = { ok: false, error: { code: 'not_found' } };
type Fixture = Awaited<ReturnType<WorkforceScenario['prepareEmployeeOnboardingAccounts']>>;
const preparations = new WeakMap<WorkforceScenario, Fixture>();

function preparationFor(scenario: WorkforceScenario) {
  const preparation = preparations.get(scenario);
  if (!preparation) throw new Error('Expected linked employee onboarding accounts');
  return preparation;
}

Given("an authorized administrator has the employee's approved employment details", async ({ workforceScenario }) => {
  const fixture = await workforceScenario.prepareEmployeeOnboardingAccounts();
  expect(await fixture.onboarding.getOwnEmployeeOnboardingInstructions(fixture.employee, {})).toEqual(notFound);
  preparations.set(workforceScenario, fixture);
});

When('the administrator prepares the agreed onboarding steps', async ({ workforceScenario }) => {
  const { onboarding, employee, administrator } = preparationFor(workforceScenario);
  const plan = {
    employeePrincipalId: employee.principal.id,
    employmentApprovalReference: 'Employment approval HR-849',
    startsOn,
    requiredActions: [nextRequiredAction, subsequentAction],
  };
  expect(await onboarding.prepareEmployeeOnboarding(employee, plan)).toEqual({ ok: false, error: { code: 'forbidden' } });
  const preparer = {
    ...administrator, principal: { ...administrator.principal, permissions: ['onboarding.employee.prepare'] },
  };
  expect(await onboarding.prepareEmployeeOnboarding(preparer, { ...plan, employmentApprovalReference: '' }))
    .toEqual({ ok: false, error: { code: 'invalid_input' } });
  expect(await onboarding.prepareEmployeeOnboarding(preparer, plan)).toEqual({ ok: true, value: true });
  expect(await onboarding.prepareEmployeeOnboarding(preparer, { ...plan, requiredActions: [subsequentAction] }))
    .toEqual({ ok: false, error: { code: 'conflict' } });
});

Then('the employee can receive instructions for the next required action', async ({ workforceScenario }) => {
  const { onboarding, employee, administrator } = preparationFor(workforceScenario);
  expect(await onboarding.getOwnEmployeeOnboardingInstructions(administrator, {})).toEqual(notFound);
  expect(await onboarding.getOwnEmployeeOnboardingInstructions({
    ...employee, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, {})).toEqual(notFound);
  expect(await onboarding.getOwnEmployeeOnboardingInstructions(employee, {})).toEqual({
    ok: true, value: { startsOn, nextRequiredAction },
  });
});

const firstDayInstructions = {
  name: 'Review the workforce operations first-day plan',
  instructions: 'Meet the workforce operations lead at reception at 09:00 for the intake desk and escalation walkthrough.',
};
const inductionPlans = new WeakMap<WorkforceScenario, { startsOn: string; dayBeforeStart: Date }>();

Given("the employer has prepared induction information for the employee's role", async ({ workforceScenario }) => {
  const fixture = await workforceScenario.prepareEmployeeOnboardingAccounts();
  const { onboarding, employee, administrator } = fixture;
  const start = new Date(employee.now);
  start.setUTCDate(start.getUTCDate() + 7);
  const dayBeforeStart = new Date(start);
  dayBeforeStart.setUTCDate(dayBeforeStart.getUTCDate() - 1);
  const startsOn = start.toISOString().slice(0, 10);
  const preparer = {
    ...administrator, principal: { ...administrator.principal, permissions: ['onboarding.employee.prepare'] },
  };
  expect(await onboarding.prepareEmployeeOnboarding(preparer, {
    employeePrincipalId: employee.principal.id,
    employmentApprovalReference: 'Approved workforce operations employment',
    startsOn,
    requiredActions: [firstDayInstructions],
  })).toEqual({ ok: true, value: true });
  preparations.set(workforceScenario, fixture);
  inductionPlans.set(workforceScenario, { startsOn, dayBeforeStart });
});

When('the employee approaches the agreed start date', async ({ workforceScenario }) => {
  const { employee } = preparationFor(workforceScenario);
  const plan = inductionPlans.get(workforceScenario);
  if (!plan) throw new Error('Expected a prepared induction plan');
  preparations.set(workforceScenario, { ...preparationFor(workforceScenario), employee: { ...employee, now: plan.dayBeforeStart } });
});

Then("the employee receives relevant first-day information through the employer's chosen channel", async ({ workforceScenario }) => {
  const { onboarding, employee, administrator } = preparationFor(workforceScenario);
  const plan = inductionPlans.get(workforceScenario);
  if (!plan) throw new Error('Expected a prepared induction plan');
  expect(await onboarding.getOwnEmployeeOnboardingInstructions(employee, {})).toEqual({
    ok: true, value: { startsOn: plan.startsOn, nextRequiredAction: firstDayInstructions },
  });
  expect(await onboarding.getOwnEmployeeOnboardingInstructions({ ...administrator, now: employee.now }, {})).toEqual(notFound);
});
