import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import { Given, When, Then } from '../../support/fixtures';

const concernText = 'My manager has been changing my shift assignments after I raised a scheduling issue.';
const cases = new WeakMap<object, { receiverId: string; reportingLineContactId: string; concernId?: string }>();

Given('an employee tells a manager about a workplace concern involving a different manager', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  expect(await workforceScenario.designateEmployeeConcernContact()).toEqual({ ok: true, value: true });
  const receiverId = randomUUID();
  const reportingLineContactId = randomUUID();
  expect(await workforceScenario.prepareReportingLineContact(reportingLineContactId)).toEqual({
    ok: true, value: expect.anything(),
  });
  for (const contact of [receiverId, reportingLineContactId]) {
    expect(await workforceScenario.designateEmployeeConcernContact(contact)).toEqual({ ok: true, value: true });
  }
  cases.set(workforceScenario, { receiverId, reportingLineContactId });
});

When('the receiving manager sends the concern to an authorized contact outside the implicated reporting line', async ({ workforceScenario }) => {
  const referral = cases.get(workforceScenario);
  if (!referral) throw new Error('Expected the manager referral fixture');
  const { workforce, employee } = workforceScenario.employeeRelationsActors();
  const receiver = {
    ...employee,
    principal: {
      ...employee.principal, id: referral.receiverId as typeof employee.principal.id,
      permissions: ['workforce.employee_manager_concern.route'],
    },
  };
  const input = {
    employeePrincipalId: employee.principal.id, implicatedManagerId: workforceScenario.employeeProfileDetails.managerId,
    contactPrincipalId: workforceScenario.employeeConcernContact.principalId, concernText,
  };
  expect(await workforce.routeEmployeeManagerConcern(employee, input)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforce.routeEmployeeManagerConcern(receiver, { ...input, contactPrincipalId: referral.receiverId })).toEqual({
    ok: false, error: { code: 'conflict' },
  });
  expect(await workforce.routeEmployeeManagerConcern(receiver, { ...input, contactPrincipalId: referral.reportingLineContactId })).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  const routed = await workforce.routeEmployeeManagerConcern(receiver, input);
  if (!routed.ok) throw new Error('Expected the concern to be routed');
  referral.concernId = routed.value;
});

Then('the employee receives the contact point for follow-up', async ({ workforceScenario }) => {
  const concernId = cases.get(workforceScenario)?.concernId;
  if (!concernId) throw new Error('Expected the routed concern');
  const { workforce, employee } = workforceScenario.employeeRelationsActors();
  expect(await workforce.getOwnEmployeeManagerConcern(employee, { concernId })).toEqual({
    ok: true,
    value: {
      concernId, receivedAt: expect.any(Date), intakeStatus: 'received',
      contactPrincipalId: workforceScenario.employeeConcernContact.principalId,
      contactName: workforceScenario.employeeConcernContact.name,
    },
  });
});

Then('the receiving manager does not conduct or decide the case if conflicted', async ({ workforceScenario }) => {
  const referral = cases.get(workforceScenario);
  if (!referral?.concernId) throw new Error('Expected the routed concern');
  const { workforce, assessor } = workforceScenario.employeeRelationsActors();
  const contact = {
    ...assessor, principal: { ...assessor.principal, permissions: ['workforce.employee_manager_concern.triage'] },
  };
  const input = { concernId: referral.concernId };
  expect(await workforce.getEmployeeManagerConcernForTriage(contact, input)).toEqual({
    ok: true, value: expect.objectContaining({ concernText, intakeStatus: 'received' }),
  });
  expect(await workforce.getEmployeeManagerConcernForTriage({
    ...contact, principal: { ...contact.principal, id: referral.receiverId as typeof assessor.principal.id },
  }, input)).toEqual({ ok: false, error: { code: 'not_found' } });
});
