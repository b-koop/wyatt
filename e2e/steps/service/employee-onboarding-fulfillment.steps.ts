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
