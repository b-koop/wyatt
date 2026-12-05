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
