import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { EmployeeOnboardingStartChange } from '@wyatt/onboarding';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const previousStart = '2027-01-11';
const revisedStart = '2027-01-18';
const arrival = { name: 'Confirm first-day arrival', instructions: 'Confirm the first shift with the site coordinator.' };
const handbook = { name: 'Read the handbook', instructions: 'Read the company handbook.', dependsOnStartDate: false };
const conflict = { ok: false, error: { code: 'conflict' } };
type Fixture = Awaited<ReturnType<WorkforceScenario['prepareEmployeeOnboardingAccounts']>>;
const changes = new WeakMap<WorkforceScenario, Fixture & { changeId: string; competingId: string; recorded?: EmployeeOnboardingStartChange }>();

function changeFor(scenario: WorkforceScenario) {
  const change = changes.get(scenario);
  if (!change) throw new Error('Expected an approved start date change');
  return change;
}

function operator(context: ExecutionContext, permission: string): ExecutionContext {
  return { ...context, principal: { ...context.principal, id: randomUUID() as ExecutionContext['principal']['id'], permissions: [permission] } };
}

Given('an authorized approver has confirmed a changed employee start date', async ({ workforceScenario }) => {
  const fixture = await workforceScenario.prepareEmployeeOnboardingAccounts();
  const { onboarding, employee, administrator } = fixture;
  const employeePrincipalId = employee.principal.id;
  expect(await onboarding.prepareEmployeeOnboarding(operator(administrator, 'onboarding.employee.prepare'), {
    employeePrincipalId, startsOn: previousStart, employmentApprovalReference: 'Employment approval HR-849',
    requiredActions: [arrival, handbook],
  })).toEqual({ ok: true, value: true });
  const planChange = { employeePrincipalId, previousStart, revisedStart, approvalReference: 'Approved start-date change HR-901' };
  expect(await onboarding.approveEmployeeOnboardingStartChange(employee, planChange))
    .toEqual({ ok: false, error: { code: 'forbidden' } });
  const approver = operator(administrator, 'onboarding.employee.start_change.approve');
  const approved = await onboarding.approveEmployeeOnboardingStartChange(approver, planChange);
  const competing = await onboarding.approveEmployeeOnboardingStartChange(approver, {
    ...planChange, revisedStart: '2027-01-25', approvalReference: 'Competing change HR-902',
  });
  if (!approved.ok || !competing.ok) throw new Error('Expected both approved date changes');
  expect(await onboarding.getOwnEmployeeOnboardingInstructions(employee, {}))
    .toMatchObject({ ok: true, value: { startsOn: previousStart } });
  changes.set(workforceScenario, { ...fixture, changeId: approved.value, competingId: competing.value });
});

When('the administrator records the approved date', async ({ workforceScenario }) => {
  const state = changeFor(workforceScenario);
  const { onboarding, administrator, employee, changeId, competingId } = state;
  const now = new Date(employee.now.getTime() + 1000);
  const recorder = { ...operator(administrator, 'onboarding.employee.start_change.record'), now };
  expect(await onboarding.recordEmployeeOnboardingStartChange(employee, { changeId }))
    .toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await onboarding.recordEmployeeOnboardingStartChange({
    ...recorder, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, { changeId })).toEqual(conflict);
  const result = await onboarding.recordEmployeeOnboardingStartChange(recorder, { changeId });
  if (!result.ok) throw new Error('Expected to record the approved start-date change');
  state.recorded = result.value;
  expect(await onboarding.recordEmployeeOnboardingStartChange(recorder, { changeId })).toEqual(result);
  expect(await onboarding.recordEmployeeOnboardingStartChange({
    ...recorder, now: new Date(now.getTime() + 1000),
  }, { changeId: competingId })).toEqual(conflict);
  expect(await onboarding.getOwnEmployeeOnboardingInstructions({ ...employee, now }, {})).toEqual({
    ok: true, value: { startsOn: revisedStart, nextRequiredAction: arrival },
  });
  expect(await onboarding.getOwnEmployeeOnboardingInstructions(employee, {}))
    .toMatchObject({ ok: true, value: { startsOn: previousStart } });
});

Then('the administrator can identify which instructions, tasks, or dependent arrangements need review', async ({ workforceScenario }) => {
  expect(changeFor(workforceScenario).recorded).toEqual({
    previousStart, revisedStart, actionsNeedingReview: [arrival.name],
  });
});
