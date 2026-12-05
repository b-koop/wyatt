import { expect } from '@playwright/test';
import { Given, When, Then } from '../../support/fixtures';

const reason = 'The investigator needs more time to review the records requested from another site.';
const investigations = new WeakMap<object, { concernId: string; originalDate: Date; updatedAt: Date; revisedDate: Date }>();

Given('an investigation cannot meet its expected update date', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  expect(await workforceScenario.designateEmployeeConcernContact()).toEqual({ ok: true, value: true });
  const concern = await workforceScenario.submitEmployeeManagerConcern('I would like a review of repeated changes to my shifts.');
  if (!concern.ok) throw new Error('Expected the recorded employee concern');
  const { workforce, employee, assessor } = workforceScenario.employeeRelationsActors();
  const handler = { ...assessor, principal: { ...assessor.principal, permissions: ['workforce.employee_manager_concern.triage'] } };
  const originalDate = new Date(employee.now.getTime() + 3_600_000);
  const updatedAt = new Date(originalDate.getTime() + 1_000);
  const revisedDate = new Date(originalDate.getTime() + 86_400_000);
  const input = { concernId: concern.value, kind: 'schedule', expectedUpdateAt: originalDate } as const;
  expect(await workforce.publishEmployeeConcernInvestigationUpdate(handler, input)).toEqual({ ok: true, value: true });
  expect(await workforce.getOwnEmployeeManagerConcern(employee, { concernId: concern.value })).toMatchObject({
    ok: true, value: { investigationUpdate: { status: 'unresolved', expectedUpdateAt: originalDate } },
  });
  investigations.set(workforceScenario, { concernId: concern.value, originalDate, updatedAt, revisedDate });
});

When('the case handler updates the employee', async ({ workforceScenario }) => {
  const investigation = investigations.get(workforceScenario);
  if (!investigation) throw new Error('Expected a scheduled investigation update');
  const { workforce, assessor, employee } = workforceScenario.employeeRelationsActors();
  const handler = {
    ...assessor, now: investigation.updatedAt,
    principal: { ...assessor.principal, permissions: ['workforce.employee_manager_concern.triage'] },
  };
  const input = {
    concernId: investigation.concernId, kind: 'delay', expectedUpdateAt: investigation.revisedDate,
    previousExpectedUpdateAt: investigation.originalDate, reason,
  } as const;
  expect(await workforce.publishEmployeeConcernInvestigationUpdate({
    ...handler, principal: { ...handler.principal, id: employee.principal.id },
  }, input)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforce.publishEmployeeConcernInvestigationUpdate(handler, input)).toEqual({ ok: true, value: true });
  expect(await workforce.publishEmployeeConcernInvestigationUpdate(handler, input)).toEqual({ ok: false, error: { code: 'conflict' } });
});

Then('the employee receives the reason for delay; a revised expected update follows', async ({ workforceScenario }) => {
  const investigation = investigations.get(workforceScenario);
  if (!investigation) throw new Error('Expected a scheduled investigation update');
  const { workforce, employee } = workforceScenario.employeeRelationsActors();
  expect(await workforce.getOwnEmployeeManagerConcern({
    ...employee, now: investigation.updatedAt,
  }, { concernId: investigation.concernId })).toMatchObject({
    ok: true, value: { investigationUpdate: { expectedUpdateAt: investigation.revisedDate, delayReason: reason } },
  });
});

Then('the case remains visibly unresolved until a decision or other explained closure', async ({ workforceScenario }) => {
  const investigation = investigations.get(workforceScenario);
  if (!investigation) throw new Error('Expected a scheduled investigation update');
  const { workforce, employee } = workforceScenario.employeeRelationsActors();
  expect(await workforce.getOwnEmployeeManagerConcern({
    ...employee, now: new Date(investigation.revisedDate.getTime() + 1_000),
  }, { concernId: investigation.concernId })).toMatchObject({
    ok: true, value: { intakeStatus: 'received', investigationUpdate: { status: 'unresolved', expectedUpdateAt: investigation.revisedDate } },
  });
});
