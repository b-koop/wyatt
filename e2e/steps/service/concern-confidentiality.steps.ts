import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import { Given, When, Then } from '../../support/fixtures';

const reports = new WeakMap<object, { concernId: string; manager: ExecutionContext }>();

Given('an employee reports sensitive conduct to a manager', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  expect(await workforceScenario.designateEmployeeConcernContact()).toEqual({ ok: true, value: true });
  const { workforce, employee } = workforceScenario.employeeRelationsActors();
  const manager: ExecutionContext = {
    ...employee,
    principal: {
      ...employee.principal, id: randomUUID() as ExecutionContext['principal']['id'],
      permissions: ['workforce.employee_manager_concern.route'],
    },
  };
  const routed = await workforce.routeEmployeeManagerConcern(manager, {
    employeePrincipalId: employee.principal.id,
    implicatedManagerId: workforceScenario.employeeProfileDetails.managerId,
    contactPrincipalId: workforceScenario.employeeConcernContact.principalId,
    concernText: 'I need to report sensitive conduct during my shift.',
  });
  if (!routed.ok) throw new Error('Expected the manager to route the reported conduct');
  reports.set(workforceScenario, { concernId: routed.value, manager });
});

When('the manager explains how the report will be handled', async ({ workforceScenario }) => {
  const report = reports.get(workforceScenario);
  if (!report) throw new Error('Expected the routed conduct report');
  const { workforce, employee, assessor } = workforceScenario.employeeRelationsActors();
  const input = { concernId: report.concernId };
  expect(await workforce.getOwnEmployeeConcernConfidentialityNotice(employee, input)).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  expect(await workforce.sendEmployeeConcernConfidentialityNotice({
    ...assessor, principal: { ...assessor.principal, permissions: report.manager.principal.permissions },
  }, input)).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforce.sendEmployeeConcernConfidentialityNotice(report.manager, input)).toEqual({ ok: true, value: true });
});

Then('the employee is told that information will be limited to people who need it where possible', async ({ workforceScenario }) => {
  const report = reports.get(workforceScenario);
  if (!report) throw new Error('Expected the routed conduct report');
  const { workforce, employee } = workforceScenario.employeeRelationsActors();
  expect(await workforce.getOwnEmployeeConcernConfidentialityNotice(employee, { concernId: report.concernId })).toEqual({
    ok: true, value: {
      sentAt: report.manager.now,
      message: expect.stringContaining('limit sharing to people who need the information wherever possible'),
    },
  });
});

Then('the manager does not promise absolute secrecy', async ({ workforceScenario }) => {
  const report = reports.get(workforceScenario);
  if (!report) throw new Error('Expected the routed conduct report');
  const { workforce, employee, assessor } = workforceScenario.employeeRelationsActors();
  const input = { concernId: report.concernId };
  const later = new Date(report.manager.now.getTime() + 1000);
  expect(await workforce.sendEmployeeConcernConfidentialityNotice({ ...report.manager, now: later }, input)).toEqual({ ok: true, value: true });
  expect(await workforce.getOwnEmployeeConcernConfidentialityNotice({ ...employee, now: later }, input)).toEqual({
    ok: true, value: {
      sentAt: report.manager.now,
      message: 'We will limit sharing to people who need the information wherever possible. ' +
        'We may need to share information to review the report, respond to it, or meet legal obligations. ' +
        'We cannot promise absolute confidentiality.',
    },
  });
  expect(await workforce.getOwnEmployeeConcernConfidentialityNotice(assessor, input)).toEqual({
    ok: false, error: { code: 'not_found' },
  });
});
