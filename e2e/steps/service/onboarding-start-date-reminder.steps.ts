import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const configuration = { daysFromStart: -3, message: 'Review your first-day instructions before your start date.' };
const forbidden = { ok: false, error: { code: 'forbidden' } };
type Fixture = Awaited<ReturnType<WorkforceScenario['prepareEmployeeOnboardingAccounts']>>;
const drafts = new WeakMap<WorkforceScenario, Fixture & { configurator: ExecutionContext; draftId?: string }>();

function draftFor(scenario: WorkforceScenario) {
  const draft = drafts.get(scenario);
  if (!draft) throw new Error('Expected an onboarding reminder configuration');
  return draft;
}

Given('the organization has chosen to automate a reminder relative to a start date', async ({ workforceScenario }) => {
  const fixture = await workforceScenario.prepareEmployeeOnboardingAccounts();
  const { onboarding, administrator, employee } = fixture;
  expect(await onboarding.prepareEmployeeOnboarding({
    ...administrator, principal: { ...administrator.principal, permissions: ['onboarding.employee.prepare'] },
  }, {
    employeePrincipalId: employee.principal.id, startsOn: '2027-01-11', employmentApprovalReference: 'Employment approval HR-849',
    requiredActions: [{ name: 'Review arrival instructions', instructions: 'Read the site guide.' }],
  })).toEqual({ ok: true, value: true });
  drafts.set(workforceScenario, {
    ...fixture, configurator: {
      ...administrator, principal: { ...administrator.principal, permissions: ['onboarding.employee.reminder.configure'] },
    },
  });
});

When('an authorized administrator configures the reminder or its intended recipients', async ({ workforceScenario }) => {
  const draft = draftFor(workforceScenario);
  const { onboarding, employee, configurator } = draft;
  expect(await onboarding.configureStartDateReminder(employee, configuration)).toEqual(forbidden);
  expect(await onboarding.configureStartDateReminder(configurator, { ...configuration, daysFromStart: 0.5 }))
    .toEqual({ ok: false, error: { code: 'invalid_input' } });
  const configured = await onboarding.configureStartDateReminder(configurator, configuration);
  if (!configured.ok) throw new Error('Expected a saved start-date reminder draft');
  draft.draftId = configured.value;
});

Then('the administrator can review the trigger, message, or worker group before enabling it', async ({ workforceScenario }) => {
  const { onboarding, employee, configurator, draftId } = draftFor(workforceScenario);
  if (!draftId) throw new Error('Expected the reminder draft identifier');
  expect(await onboarding.getStartDateReminderDraft(configurator, { draftId })).toEqual({
    ok: true, value: {
      id: draftId, ...configuration, trigger: 'employee_start_date', workerGroup: 'employees_with_prepared_onboarding', status: 'draft',
    },
  });
  expect(await onboarding.getStartDateReminderDraft(employee, { draftId })).toEqual(forbidden);
  expect(await onboarding.getStartDateReminderDraft({
    ...configurator, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, { draftId })).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await onboarding.listOwnEmployeeOnboardingReminders(employee, {})).toEqual({ ok: true, value: [] });
});
