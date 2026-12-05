import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { EmployeeOnboardingProgress } from '@wyatt/onboarding';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const requiredActions = [
  { name: 'Read the site introduction', instructions: 'Review the site guide.' },
  { name: 'Check in with the coordinator', instructions: 'Contact the duty coordinator.' },
  { name: 'Confirm equipment availability', instructions: 'Check the equipment desk.' },
];
const forbidden = { ok: false, error: { code: 'forbidden' } };
type Fixture = Awaited<ReturnType<WorkforceScenario['prepareEmployeeOnboardingAccounts']>>;
const records = new WeakMap<WorkforceScenario, Fixture & { now: Date; progress?: EmployeeOnboardingProgress }>();

function recordsFor(scenario: WorkforceScenario) {
  const record = records.get(scenario);
  if (!record) throw new Error('Expected a prepared onboarding plan');
  return record;
}

Given('an administrator has permission to view relevant onboarding records', async ({ workforceScenario }) => {
  const fixture = await workforceScenario.prepareEmployeeOnboardingAccounts();
  const { onboarding, administrator, employee } = fixture;
  const employeePrincipalId = employee.principal.id;
  expect(await onboarding.prepareEmployeeOnboarding({
    ...administrator, principal: { ...administrator.principal, permissions: ['onboarding.employee.prepare'] },
  }, { employeePrincipalId, startsOn: '2027-01-11', employmentApprovalReference: 'Employment approval HR-849', requiredActions }))
    .toEqual({ ok: true, value: true });
  const now = new Date(employee.now.getTime() + 1000);
  const recorder = {
    ...administrator, now, principal: { ...administrator.principal, permissions: ['onboarding.employee.progress.record'] },
  };
  const completion = { employeePrincipalId, actionNumber: 1, status: 'completed' as const };
  expect(await onboarding.recordEmployeeOnboardingProgress(employee, completion)).toEqual(forbidden);
  expect(await onboarding.recordEmployeeOnboardingProgress(recorder, completion)).toEqual({ ok: true, value: true });
  expect(await onboarding.recordEmployeeOnboardingProgress(recorder, { employeePrincipalId, actionNumber: 3, status: 'blocked' }))
    .toEqual({ ok: true, value: true });
  expect(await onboarding.recordEmployeeOnboardingProgress(recorder, { ...completion, actionNumber: 4 }))
    .toEqual({ ok: false, error: { code: 'conflict' } });
  records.set(workforceScenario, { ...fixture, now });
});

When("the administrator reviews a worker's onboarding progress", async ({ workforceScenario }) => {
  const record = recordsFor(workforceScenario);
  const { onboarding, administrator, employee, now } = record;
  const input = { employeePrincipalId: employee.principal.id };
  expect(await onboarding.getEmployeeOnboardingProgress(employee, input)).toEqual(forbidden);
  const reader = { ...administrator, principal: { ...administrator.principal, permissions: ['onboarding.employee.progress.read'] } };
  expect(await onboarding.getEmployeeOnboardingProgress({
    ...reader, now, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, input)).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await onboarding.getEmployeeOnboardingProgress(reader, input)).toEqual({
    ok: true, value: { ...input, actions: requiredActions.map(({ name }, index) => ({ actionNumber: index + 1, name, status: 'outstanding' })) },
  });
  const result = await onboarding.getEmployeeOnboardingProgress({ ...reader, now }, input);
  if (!result.ok) throw new Error('Expected the onboarding progress report');
  record.progress = result.value;
});

Then('the administrator can identify completed, outstanding, or blocked tasks', async ({ workforceScenario }) => {
  const { onboarding, employee, now, progress } = recordsFor(workforceScenario);
  expect(progress?.actions).toEqual([
    { actionNumber: 1, name: requiredActions[0]!.name, status: 'completed' },
    { actionNumber: 2, name: requiredActions[1]!.name, status: 'outstanding' },
    { actionNumber: 3, name: requiredActions[2]!.name, status: 'blocked' },
  ]);
  expect(await onboarding.getOwnEmployeeOnboardingInstructions({ ...employee, now }, {})).toMatchObject({
    ok: true, value: { nextRequiredAction: requiredActions[1] },
  });
});
