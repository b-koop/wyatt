import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import { Given, When, Then } from '../../support/fixtures';

const concernText = 'I want to report sensitive conduct at a scheduling meeting.';
const concerns = new WeakMap<object, string>();

Given('a concern has reached an authorized case handler', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  expect(await workforceScenario.designateEmployeeConcernContact()).toEqual({ ok: true, value: true });
  const result = await workforceScenario.submitEmployeeManagerConcern(concernText);
  if (!result.ok) throw new Error('Expected intake to record the concern');
  concerns.set(workforceScenario, result.value);
  expect(await workforceScenario.readEmployeeManagerConcernForTriage()).toMatchObject({
    ok: true, value: { concernId: result.value, concernText },
  });
});

When('the case handler records receipt', async ({ workforceScenario }) => {
  const concernId = concerns.get(workforceScenario);
  if (!concernId) throw new Error('Expected a recorded concern');
  const { workforce, employee, assessor } = workforceScenario.employeeRelationsActors();
  const contact = { ...assessor, principal: { ...assessor.principal, permissions: ['workforce.employee_manager_concern.triage'] } };
  const input = { concernId };
  expect((await workforce.getOwnEmployeeManagerConcern(employee, input))).not.toHaveProperty('value.acknowledgedAt');
  expect(await workforce.acknowledgeEmployeeManagerConcern(assessor, input)).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  expect(await workforce.acknowledgeEmployeeManagerConcern({
    ...contact, principal: { ...contact.principal, id: randomUUID() as typeof contact.principal.id },
  }, input)).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforce.acknowledgeEmployeeManagerConcern(contact, input)).toEqual({ ok: true, value: true });
  expect(await workforce.acknowledgeEmployeeManagerConcern({
    ...contact, now: new Date(contact.now.getTime() + 1000),
  }, input)).toEqual({ ok: true, value: true });
});

Then('the employee receives an acknowledgement; the next contact point is provided', async ({ workforceScenario }) => {
  const concernId = concerns.get(workforceScenario);
  if (!concernId) throw new Error('Expected a recorded concern');
  const { workforce, employee } = workforceScenario.employeeRelationsActors();
  expect(await workforce.getOwnEmployeeManagerConcern(employee, { concernId })).toEqual({
    ok: true, value: {
      concernId, contactPrincipalId: workforceScenario.employeeConcernContact.principalId,
      contactName: workforceScenario.employeeConcernContact.name, intakeStatus: 'received',
      receivedAt: expect.any(Date), acknowledgedAt: employee.now,
    },
  });
});

Then('unrelated staff cannot view the sensitive case details', async ({ workforceScenario }) => {
  expect(await workforceScenario.readEmployeeManagerConcernForTriage('manager')).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  expect(await workforceScenario.readEmployeeManagerConcernForTriage('other_organization')).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  expect(await workforceScenario.readOwnEmployeeManagerConcern('manager')).toEqual({
    ok: false, error: { code: 'not_found' },
  });
});
