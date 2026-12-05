import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const approvedItems = [
  { kind: 'access', item: 'Project workspace', approvalReference: 'Access approval AC-35', fulfillmentContact: 'Identity Operations' },
  { kind: 'equipment', item: 'Work laptop', approvalReference: 'Equipment approval EQ-76', fulfillmentContact: 'Equipment Intake' },
] as const;
const forbidden = { ok: false, error: { code: 'forbidden' } };
const conflict = { ok: false, error: { code: 'conflict' } };
type Fixture = Awaited<ReturnType<WorkforceScenario['prepareEmployeeOnboardingAccounts']>>;
const prepared = new WeakMap<WorkforceScenario, Fixture & { requests: string[] }>();

function preparationFor(scenario: WorkforceScenario) {
  const preparation = prepared.get(scenario);
  if (!preparation) throw new Error('Expected approved employee onboarding');
  return preparation;
}

Given("an employee's role or start date is approved; the administrator can request access or equipment", async ({ workforceScenario }) => {
  const fixture = await workforceScenario.prepareEmployeeOnboardingAccounts();
  const { onboarding, employee, administrator } = fixture;
  const employeePrincipalId = employee.principal.id;
  const requester = { ...administrator, principal: { ...administrator.principal, permissions: ['onboarding.employee.fulfillment.submit'] } };
  expect(await onboarding.submitEmployeeOnboardingFulfillment(requester, { employeePrincipalId, ...approvedItems[0] }))
    .toEqual(conflict);
  expect(await onboarding.prepareEmployeeOnboarding({
    ...administrator, principal: { ...administrator.principal, permissions: ['onboarding.employee.prepare'] },
  }, {
    employeePrincipalId, employmentApprovalReference: 'Employment approval HR-849', startsOn: '2027-01-11',
    requiredActions: [{ name: 'Confirm arrival', instructions: 'Check in with the site coordinator.' }],
  })).toEqual({ ok: true, value: true });
  prepared.set(workforceScenario, { ...fixture, administrator: requester, requests: [] });
});

When('the administrator submits approved access or equipment requests', async ({ workforceScenario }) => {
  const { onboarding, employee, administrator, requests } = preparationFor(workforceScenario);
  for (const item of approvedItems) {
    const input = { employeePrincipalId: employee.principal.id, ...item };
    expect(await onboarding.submitEmployeeOnboardingFulfillment(employee, input)).toEqual(forbidden);
    expect(await onboarding.submitEmployeeOnboardingFulfillment(administrator, { ...input, approvalReference: '' }))
      .toEqual({ ok: false, error: { code: 'invalid_input' } });
    const submitted = await onboarding.submitEmployeeOnboardingFulfillment(administrator, input);
    if (!submitted.ok) throw new Error('Expected the approved fulfillment request to be recorded');
    requests.push(submitted.value);
    expect(await onboarding.submitEmployeeOnboardingFulfillment(administrator, { ...input, fulfillmentContact: 'Different team' }))
      .toEqual(conflict);
  }
});

Then('the administrator can identify the responsible fulfillment contact or outstanding handoff', async ({ workforceScenario }) => {
  const { onboarding, employee, administrator, requests } = preparationFor(workforceScenario);
  for (const [index, requestId] of requests.entries()) {
    const { kind, item, fulfillmentContact } = approvedItems[index]!;
    expect(await onboarding.getEmployeeOnboardingFulfillment(administrator, { requestId })).toEqual({
      ok: true, value: { kind, item, fulfillmentContact, status: 'awaiting_fulfillment' },
    });
    expect(await onboarding.getEmployeeOnboardingFulfillment(employee, { requestId })).toEqual(forbidden);
    expect(await onboarding.getEmployeeOnboardingFulfillment({
      ...administrator, organizationId: randomUUID() as ExecutionContext['organizationId'],
    }, { requestId })).toEqual({ ok: false, error: { code: 'not_found' } });
  }
});

const startDate = '2027-01-11';
const orientation = 'Meet the workforce operations lead at reception for the intake desk walkthrough at 09:00.';
const equipmentHandoff = 'Collect the assigned work laptop from Equipment Intake after orientation.';
const missingItemsContact = 'Contact Equipment Intake if the laptop or charger is missing.';
const startAction = {
  name: 'Follow first-day orientation and equipment instructions',
  instructions: [orientation, equipmentHandoff, missingItemsContact].join(' '),
};
const startInstructions = new WeakMap<WorkforceScenario, Awaited<ReturnType<Fixture['onboarding']['getOwnEmployeeOnboardingInstructions']>>>();

Given('the organization has arranged role-relevant orientation; any equipment assigned to the employee is arranged', async ({ workforceScenario }) => {
  const fixture = await workforceScenario.prepareEmployeeOnboardingAccounts();
  const { onboarding, employee, administrator } = fixture;
  const employeePrincipalId = employee.principal.id;
  const coordinator = {
    ...administrator,
    principal: { ...administrator.principal, permissions: ['onboarding.employee.prepare', 'onboarding.employee.fulfillment.submit'] },
  };
  expect(await onboarding.prepareEmployeeOnboarding(coordinator, {
    employeePrincipalId, employmentApprovalReference: 'Approved workforce operations employment',
    startsOn: startDate, requiredActions: [startAction],
  })).toEqual({ ok: true, value: true });
  const equipment = approvedItems[1];
  const handoff = await onboarding.submitEmployeeOnboardingFulfillment(coordinator, { employeePrincipalId, ...equipment });
  if (!handoff.ok) throw new Error('Expected an approved laptop handoff request');
  expect(await onboarding.getEmployeeOnboardingFulfillment(coordinator, { requestId: handoff.value })).toEqual({
    ok: true, value: {
      kind: equipment.kind, item: equipment.item, fulfillmentContact: equipment.fulfillmentContact, status: 'awaiting_fulfillment',
    },
  });
  prepared.set(workforceScenario, { ...fixture, requests: [handoff.value] });
});

When('the employee reviews the start instructions', async ({ workforceScenario }) => {
  const { onboarding, employee } = preparationFor(workforceScenario);
  startInstructions.set(workforceScenario, await onboarding.getOwnEmployeeOnboardingInstructions(employee, {}));
});

Then('the employee can identify the orientation plan, equipment handoff, contact for missing items', async ({ workforceScenario }) => {
  const { onboarding, administrator } = preparationFor(workforceScenario);
  expect(startInstructions.get(workforceScenario)).toEqual({
    ok: true, value: { startsOn: startDate, nextRequiredAction: startAction },
  });
  expect(await onboarding.getOwnEmployeeOnboardingInstructions(administrator, {})).toEqual({
    ok: false, error: { code: 'not_found' },
  });
});
