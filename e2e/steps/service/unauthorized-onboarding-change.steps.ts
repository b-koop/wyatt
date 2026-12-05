import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const previousStart = '2027-01-11';
const revisedStart = '2027-01-18';
const businessArea = 'Employee onboarding changes';
const nextStepOwner = 'People Operations approvals';
const forbidden = { ok: false, error: { code: 'forbidden' } };
type Fixture = Awaited<ReturnType<WorkforceScenario['prepareEmployeeOnboardingAccounts']>>;
const preparations = new WeakMap<WorkforceScenario, Fixture>();

function preparationFor(scenario: WorkforceScenario) {
  const preparation = preparations.get(scenario);
  if (!preparation) throw new Error('Expected the prepared employee onboarding plan');
  return preparation;
}

Given("an administrator lacks authority to change an employee's approved engagement details", async ({ workforceScenario }) => {
  const fixture = await workforceScenario.prepareEmployeeOnboardingAccounts();
  const { onboarding, employee, administrator } = fixture;
  const preparer = { ...administrator, principal: { ...administrator.principal, permissions: ['onboarding.employee.prepare'] } };
  expect(await onboarding.prepareEmployeeOnboarding(preparer, {
    employeePrincipalId: employee.principal.id, startsOn: previousStart, employmentApprovalReference: 'Employment approval HR-849',
    requiredActions: [{ name: 'Confirm arrival', instructions: 'Check in with the site coordinator.' }],
  })).toEqual({ ok: true, value: true });
  await workforceScenario.configureBusinessRequestRoute(businessArea, nextStepOwner);
  preparations.set(workforceScenario, fixture);
});

When('the administrator attempts that change', async ({ workforceScenario }) => {
  const { onboarding, employee, administrator } = preparationFor(workforceScenario);
  const recorder = {
    ...administrator, principal: { ...administrator.principal, permissions: ['onboarding.employee.start_change.record'] },
  };
  expect(await onboarding.approveEmployeeOnboardingStartChange(recorder, {
    employeePrincipalId: employee.principal.id, previousStart, revisedStart, approvalReference: 'Proposed change HR-850',
  })).toEqual(forbidden);
  expect(await onboarding.recordEmployeeOnboardingStartChange(recorder, { changeId: randomUUID() }))
    .toEqual({ ok: false, error: { code: 'conflict' } });
});

Then('the change is not presented as approved; the administrator can identify the authorized review route', async ({ workforceScenario }) => {
  const { onboarding, workflow, employee, administrator } = preparationFor(workforceScenario);
  expect(await onboarding.getOwnEmployeeOnboardingInstructions(employee, {}))
    .toMatchObject({ ok: true, value: { startsOn: previousStart } });
  const reader = {
    ...administrator, principal: { ...administrator.principal, permissions: ['workflow.business_request.route.read'] },
  };
  expect(await workflow.getBusinessRequestRoute(employee, { businessArea })).toEqual(forbidden);
  expect(await workflow.getBusinessRequestRoute(reader, { businessArea })).toEqual({ ok: true, value: { businessArea, nextStepOwner } });
  expect(await workflow.getBusinessRequestRoute({
    ...reader, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, { businessArea })).toEqual({ ok: false, error: { code: 'not_found' } });
});
