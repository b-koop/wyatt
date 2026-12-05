import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const previousStart = '2027-01-11';
const reportedStart = '2027-01-18';
const firstAction = { name: 'Confirm arrival', instructions: 'Check in with the site coordinator.' };
const conflict = { ok: false, error: { code: 'conflict' } };
const notFound = { ok: false, error: { code: 'not_found' } };
type Fixture = Awaited<ReturnType<WorkforceScenario['prepareEmployeeOnboardingAccounts']>>;
const reports = new WeakMap<WorkforceScenario, Fixture & { reportId: string; preparer: ExecutionContext }>();

function reportFor(scenario: WorkforceScenario) {
  const report = reports.get(scenario);
  if (!report) throw new Error('Expected an employee start date report');
  return report;
}

Given("the employee's agreed start date has changed", async ({ workforceScenario }) => {
  const fixture = await workforceScenario.prepareEmployeeOnboardingAccounts();
  const { onboarding, employee, administrator } = fixture;
  const preparer = { ...administrator, principal: { ...administrator.principal, permissions: ['onboarding.employee.prepare'] } };
  expect(await onboarding.prepareEmployeeOnboarding(preparer, {
    employeePrincipalId: employee.principal.id, startsOn: previousStart,
    employmentApprovalReference: 'Approved employment start', requiredActions: [firstAction],
  })).toEqual({ ok: true, value: true });
  const reportId = randomUUID();
  expect(await onboarding.getOwnEmployeeStartChangeReport(employee, { reportId })).toEqual(notFound);
  expect(await onboarding.listAssignedEmployeeStartChangeReports(preparer, {})).toEqual({ ok: true, value: [] });
  reports.set(workforceScenario, { ...fixture, reportId, preparer });
});

When('the employee reports the new date to the employer', async ({ workforceScenario }) => {
  const { onboarding, employee, administrator, reportId } = reportFor(workforceScenario);
  const input = { reportId, previousStart, reportedStart };
  expect(await onboarding.reportOwnEmployeeStartChange(administrator, input)).toEqual(conflict);
  expect(await onboarding.reportOwnEmployeeStartChange(employee, { ...input, previousStart: '2027-01-10' })).toEqual(conflict);
  expect(await onboarding.reportOwnEmployeeStartChange(employee, { ...input, reportedStart: '2027-02-30' }))
    .toEqual({ ok: false, error: { code: 'invalid_input' } });
  const result = await onboarding.reportOwnEmployeeStartChange(employee, input);
  expect(result).toEqual({
    ok: true, value: {
      ...input, status: 'received', receivedAt: employee.now, responsiblePrincipalId: administrator.principal.id,
    },
  });
  const later = { ...employee, now: new Date(employee.now.getTime() + 60000) };
  expect(await onboarding.reportOwnEmployeeStartChange(later, input)).toEqual(result);
  expect(await onboarding.reportOwnEmployeeStartChange(employee, { ...input, reportedStart: '2027-01-20' })).toEqual(conflict);
});

Then('the employee can identify whether the change was received; who will confirm updated instructions', async ({ workforceScenario }) => {
  const { onboarding, employee, preparer, reportId } = reportFor(workforceScenario);
  const receipt = {
    reportId, previousStart, reportedStart, status: 'received', receivedAt: employee.now, responsiblePrincipalId: preparer.principal.id,
  };
  expect(await onboarding.getOwnEmployeeStartChangeReport(employee, { reportId })).toEqual({ ok: true, value: receipt });
  expect(await onboarding.getOwnEmployeeStartChangeReport(preparer, { reportId })).toEqual(notFound);
  expect(await onboarding.listAssignedEmployeeStartChangeReports(preparer, {})).toEqual({
    ok: true, value: [{ ...receipt, employeePrincipalId: employee.principal.id }],
  });
  expect(await onboarding.listAssignedEmployeeStartChangeReports(employee, {})).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await onboarding.listAssignedEmployeeStartChangeReports({
    ...preparer, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, {})).toEqual({ ok: true, value: [] });
  expect(await onboarding.getOwnEmployeeOnboardingInstructions(employee, {})).toEqual({
    ok: true, value: { startsOn: previousStart, nextRequiredAction: firstAction },
  });
});
