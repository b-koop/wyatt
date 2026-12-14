import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const action = 'Confirm your first shift';
const forbidden = { ok: false, error: { code: 'forbidden' } };
const conflict = { ok: false, error: { code: 'conflict' } };
type Fixture = Awaited<ReturnType<WorkforceScenario['prepareEmployeeOnboardingAccounts']>>;
const reminders = new WeakMap<WorkforceScenario, Fixture & { sender: ExecutionContext; reminderId: string }>();

function reminderFor(scenario: WorkforceScenario) {
  const reminder = reminders.get(scenario);
  if (!reminder) throw new Error('Expected onboarding tasks and a reminder sender');
  return reminder;
}

Given('a worker has outstanding onboarding tasks; the administrator has authority to contact the worker', async ({ workforceScenario }) => {
  const fixture = await workforceScenario.prepareEmployeeOnboardingAccounts();
  const { onboarding, administrator, employee } = fixture;
  const employeePrincipalId = employee.principal.id;
  expect(await onboarding.prepareEmployeeOnboarding({
    ...administrator, principal: { ...administrator.principal, permissions: ['onboarding.employee.prepare'] },
  }, {
    employeePrincipalId, startsOn: '2027-01-11', employmentApprovalReference: 'Employment approval HR-849',
    requiredActions: [{ name: 'Read the handbook', instructions: 'Read the site guide.' }, { name: action, instructions: 'Contact the coordinator.' }],
  })).toEqual({ ok: true, value: true });
  expect(await onboarding.recordEmployeeOnboardingProgress({
    ...administrator, principal: { ...administrator.principal, permissions: ['onboarding.employee.progress.record'] },
  }, { employeePrincipalId, actionNumber: 1, status: 'completed' })).toEqual({ ok: true, value: true });
  reminders.set(workforceScenario, {
    ...fixture, reminderId: randomUUID(), sender: {
      ...administrator, principal: { ...administrator.principal, permissions: ['onboarding.employee.reminder.send'] },
    },
  });
});

When('the administrator sends a reminder', async ({ workforceScenario }) => {
  const { onboarding, employee, sender, reminderId } = reminderFor(workforceScenario);
  const input = { reminderId, employeePrincipalId: employee.principal.id };
  expect(await onboarding.sendEmployeeOnboardingReminder(employee, input)).toEqual(forbidden);
  expect(await onboarding.sendEmployeeOnboardingReminder({
    ...sender, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, input)).toEqual(conflict);
  expect(await onboarding.sendEmployeeOnboardingReminder(sender, input)).toEqual({
    ok: true, value: { ...input, outstandingActions: [action], status: 'available_in_app' },
  });
});

Then("the administrator can confirm the reminder's recipient or delivery status", async ({ workforceScenario }) => {
  const { onboarding, administrator, employee, sender, reminderId } = reminderFor(workforceScenario);
  const input = { reminderId, employeePrincipalId: employee.principal.id };
  const reminder = { ...input, outstandingActions: [action], status: 'available_in_app' };
  expect(await onboarding.sendEmployeeOnboardingReminder(sender, input)).toEqual({ ok: true, value: reminder });
  expect(await onboarding.listOwnEmployeeOnboardingReminders(employee, {})).toEqual({ ok: true, value: [reminder] });
  expect(await onboarding.listOwnEmployeeOnboardingReminders(administrator, {})).toEqual({ ok: true, value: [] });
  const now = new Date(sender.now.getTime() + 1000);
  expect(await onboarding.recordEmployeeOnboardingProgress({
    ...administrator, now, principal: { ...administrator.principal, permissions: ['onboarding.employee.progress.record'] },
  }, { employeePrincipalId: input.employeePrincipalId, actionNumber: 2, status: 'completed' })).toEqual({ ok: true, value: true });
  expect(await onboarding.sendEmployeeOnboardingReminder({ ...sender, now }, { ...input, reminderId: randomUUID() }))
    .toEqual(conflict);
});
