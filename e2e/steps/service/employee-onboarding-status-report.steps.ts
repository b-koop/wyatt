import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { EmployeeOnboardingStatusReport } from '@wyatt/onboarding';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

type Fixture = Awaited<ReturnType<WorkforceScenario['prepareEmployeeOnboardingAccounts']>>;
const reports = new WeakMap<WorkforceScenario, Fixture & { reporter: ExecutionContext; report?: EmployeeOnboardingStatusReport }>();
const forbidden = { ok: false, error: { code: 'forbidden' } };

function reportFor(scenario: WorkforceScenario) {
  const report = reports.get(scenario);
  if (!report) throw new Error('Expected prepared onboarding reports');
  return report;
}

Given('an administrator has permission to report onboarding information', async ({ workforceScenario }) => {
  const fixture = await workforceScenario.prepareEmployeeOnboardingAccounts();
  const { onboarding, administrator, employee } = fixture;
  const employeePrincipalId = employee.principal.id;
  expect(await onboarding.prepareEmployeeOnboarding({
    ...administrator, principal: { ...administrator.principal, permissions: ['onboarding.employee.prepare'] },
  }, {
    employeePrincipalId, employmentApprovalReference: 'Sensitive employment approval HR-100', startsOn: '2027-01-11',
    requiredActions: [
      { name: 'Review confidential induction material', instructions: 'Read the guide in your private workspace.' },
      { name: 'Complete site introduction', instructions: 'Check in with the coordinator.' },
      { name: 'Collect equipment', instructions: 'Visit the secure equipment desk.' },
    ],
  })).toEqual({ ok: true, value: true });
  const now = new Date(employee.now.getTime() + 1000);
  const recorder = { ...administrator, now, principal: { ...administrator.principal, permissions: ['onboarding.employee.progress.record'] } };
  expect(await onboarding.recordEmployeeOnboardingProgress(recorder, { employeePrincipalId, actionNumber: 1, status: 'completed' }))
    .toEqual({ ok: true, value: true });
  expect(await onboarding.recordEmployeeOnboardingProgress(recorder, { employeePrincipalId, actionNumber: 3, status: 'blocked' }))
    .toEqual({ ok: true, value: true });
  const reporter = { ...administrator, now, principal: { ...administrator.principal, permissions: ['onboarding.employee.progress.report'] } };
  reports.set(workforceScenario, { ...fixture, reporter });
});

When('the administrator prepares a status report', async ({ workforceScenario }) => {
  const state = reportFor(workforceScenario);
  const { onboarding, employee, reporter } = state;
  expect(await onboarding.getEmployeeOnboardingStatusReport(employee, {})).toEqual(forbidden);
  const result = await onboarding.getEmployeeOnboardingStatusReport(reporter, {});
  if (!result.ok) throw new Error('Expected an authorized onboarding report');
  state.report = result.value;
});

Then('the report contains only information the administrator is authorized to access', async ({ workforceScenario }) => {
  const { onboarding, reporter, employee, report } = reportFor(workforceScenario);
  expect(report).toEqual({ employees: 1, completed: 1, outstanding: 1, blocked: 1 });
  expect(await onboarding.getEmployeeOnboardingProgress(reporter, { employeePrincipalId: employee.principal.id }))
    .toEqual(forbidden);
  expect(await onboarding.getEmployeeOnboardingStatusReport({
    ...reporter, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, {})).toEqual({ ok: true, value: { employees: 0, completed: 0, outstanding: 0, blocked: 0 } });
  expect(await onboarding.getEmployeeOnboardingStatusReport({ ...reporter, now: employee.now }, {}))
    .toEqual({ ok: true, value: { employees: 1, completed: 0, outstanding: 3, blocked: 0 } });
});
