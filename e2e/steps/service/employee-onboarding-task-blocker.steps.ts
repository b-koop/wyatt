import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const task = { name: 'Review the site safety guide', instructions: 'Read the guide in the onboarding portal.' };
const reason = 'The link to the site safety guide returns an access error.';
const startsOn = '2027-01-11';
const nextStep = 'Collect a copy from the site coordinator before the orientation session.';
const conflict = { ok: false, error: { code: 'conflict' } };
const notFound = { ok: false, error: { code: 'not_found' } };
const forbidden = { ok: false, error: { code: 'forbidden' } };
type Fixture = Awaited<ReturnType<WorkforceScenario['prepareEmployeeOnboardingAccounts']>>;
const cases = new WeakMap<WorkforceScenario, Fixture & { reportId: string; preparer: ExecutionContext }>();

function taskCase(scenario: WorkforceScenario) {
  const fixture = cases.get(scenario);
  if (!fixture) throw new Error('Expected an onboarding task for the employee');
  return fixture;
}

Given('an employee cannot complete a required onboarding task', async ({ workforceScenario }) => {
  const fixture = await workforceScenario.prepareEmployeeOnboardingAccounts();
  const { onboarding, employee, administrator } = fixture;
  const preparer = { ...administrator, principal: { ...administrator.principal, permissions: ['onboarding.employee.prepare'] } };
  expect(await onboarding.prepareEmployeeOnboarding(preparer, {
    employeePrincipalId: employee.principal.id, startsOn,
    employmentApprovalReference: 'Approved employment start', requiredActions: [task],
  })).toEqual({ ok: true, value: true });
  expect(await onboarding.getOwnEmployeeOnboardingInstructions(employee, {})).toEqual({
    ok: true, value: { startsOn, nextRequiredAction: task },
  });
  cases.set(workforceScenario, { ...fixture, preparer, reportId: randomUUID() });
});

When('the employee reports the problem to the responsible contact', async ({ workforceScenario }) => {
  const { onboarding, employee, preparer, reportId } = taskCase(workforceScenario);
  const input = { reportId, actionNumber: 1, reason };
  expect(await onboarding.reportOwnOnboardingTaskBlocker(preparer, input)).toEqual(conflict);
  expect(await onboarding.reportOwnOnboardingTaskBlocker(employee, { ...input, actionNumber: 2 })).toEqual(conflict);
  const receipt = await onboarding.reportOwnOnboardingTaskBlocker(employee, input);
  expect(receipt).toEqual({
    ok: true, value: {
      ...input, employeePrincipalId: employee.principal.id, responsiblePrincipalId: preparer.principal.id,
      nextStep: null, affectsStart: null,
    },
  });
  expect(await onboarding.reportOwnOnboardingTaskBlocker(employee, input)).toEqual(receipt);
  if (!receipt.ok) throw new Error("Expected a reported onboarding task blocker");
  expect(await onboarding.listAssignedOnboardingTaskBlockers(preparer, {})).toEqual({ ok: true, value: [receipt.value] });
});

Then('the employee can identify the next step; whether the task affects their start', async ({ workforceScenario }) => {
  const { onboarding, employee, preparer, reportId } = taskCase(workforceScenario);
  const response = { reportId, employeePrincipalId: employee.principal.id, nextStep, affectsStart: false };
  const otherOrganization = { ...preparer, organizationId: randomUUID() as ExecutionContext['organizationId'] };
  expect(await onboarding.respondToOnboardingTaskBlocker(employee, response)).toEqual(forbidden);
  expect(await onboarding.respondToOnboardingTaskBlocker(otherOrganization, response)).toEqual(conflict);
  expect(await onboarding.respondToOnboardingTaskBlocker(preparer, response)).toEqual({ ok: true, value: true });
  expect(await onboarding.respondToOnboardingTaskBlocker(preparer, response)).toEqual({ ok: true, value: true });
  expect(await onboarding.respondToOnboardingTaskBlocker(preparer, { ...response, affectsStart: true })).toEqual(conflict);
  expect(await onboarding.getOwnOnboardingTaskBlocker(employee, { reportId })).toMatchObject({
    ok: true, value: { reportId, actionNumber: 1, nextStep, affectsStart: false },
  });
  expect(await onboarding.getOwnOnboardingTaskBlocker(preparer, { reportId })).toEqual(notFound);
  expect(await onboarding.getOwnEmployeeOnboardingInstructions(employee, {})).toEqual({
    ok: true, value: { startsOn, nextRequiredAction: task },
  });
});
