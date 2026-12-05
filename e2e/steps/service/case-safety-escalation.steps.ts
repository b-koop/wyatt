import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import { Given, When, Then } from '../../support/fixtures';

const location = 'East entrance';
const immediateRisk = 'A visitor reported feeling in immediate danger at the entrance and needs assistance.';
const originalReport = immediateRisk + ' The case also contains a confidential witness statement.';
const cases = new WeakMap<object, { concernId: string; responderId: string; alertId?: string }>();

Given("a report describes a credible immediate threat to a person's safety", async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  expect(await workforceScenario.designateEmployeeConcernContact()).toEqual({ ok: true, value: true });
  const concern = await workforceScenario.submitEmployeeManagerConcern(originalReport);
  if (!concern.ok) throw new Error('Expected a recorded concern');
  const { workforce, employee } = workforceScenario.employeeRelationsActors();
  const responderId = randomUUID();
  const administrator = { ...employee, principal: { ...employee.principal, permissions: ['workforce.urgent_safety.designate'] } };
  expect(await workforce.designateUrgentSafetyResponder(administrator, { responderPrincipalId: responderId })).toEqual({
    ok: true, value: true,
  });
  cases.set(workforceScenario, { concernId: concern.value, responderId });
});

When('the receiving handler identifies the urgent risk', async ({ workforceScenario }) => {
  const incident = cases.get(workforceScenario);
  if (!incident) throw new Error('Expected a recorded concern');
  const { workforce, employee, assessor } = workforceScenario.employeeRelationsActors();
  const handler = { ...assessor, principal: { ...assessor.principal, permissions: ['workforce.employee_manager_concern.triage'] } };
  const input = { concernId: incident.concernId, location, immediateRisk };
  expect(await workforce.getEmployeeManagerConcernForTriage(handler, input)).toMatchObject({
    ok: true, value: { concernText: originalReport },
  });
  expect(await workforce.escalateEmployeeConcernRisk({
    ...handler, principal: { ...handler.principal, id: employee.principal.id },
  }, input)).toEqual({ ok: false, error: { code: 'not_found' } });
  const result = await workforce.escalateEmployeeConcernRisk(handler, input);
  if (!result.ok) throw new Error('Expected the urgent alert to reach the responder inbox');
  incident.alertId = result.value;
});

Then('the handler routes the matter promptly to an authorized urgent-response contact', async ({ workforceScenario }) => {
  const incident = cases.get(workforceScenario);
  if (!incident?.alertId) throw new Error('Expected a routed urgent alert');
  const { workforce, employee } = workforceScenario.employeeRelationsActors();
  const responder = {
    ...employee, principal: {
      ...employee.principal, id: incident.responderId as typeof employee.principal.id,
      permissions: ['workforce.urgent_safety.respond'],
    },
  };
  expect(await workforce.listUrgentSafetyAlerts(responder, {})).toEqual({
    ok: true, value: [{ alertId: incident.alertId, location, immediateRisk, receivedAt: employee.now }],
  });
});

Then('access to case details remains limited to people needed for the response', async ({ workforceScenario }) => {
  const incident = cases.get(workforceScenario);
  if (!incident) throw new Error('Expected a routed urgent alert');
  const { workforce, employee, assessor } = workforceScenario.employeeRelationsActors();
  const responder = {
    ...employee, principal: {
      ...employee.principal, id: incident.responderId as typeof employee.principal.id,
      permissions: ['workforce.urgent_safety.respond', 'workforce.employee_manager_concern.triage'],
    },
  };
  expect(await workforce.getEmployeeManagerConcernForTriage(responder, { concernId: incident.concernId })).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  expect(await workforce.listUrgentSafetyAlerts({
    ...responder, principal: { ...responder.principal, id: assessor.principal.id },
  }, {})).toEqual({ ok: true, value: [] });
});
