import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import { Given, When, Then } from '../../support/fixtures';

const incident = {
  location: 'East loading bay',
  immediateRisk: 'A ceiling panel is falling near the occupied loading bay.',
  confidentialNotes: 'The employee disclosed unrelated private circumstances.',
};
const alertIds = new WeakMap<object, string>();

Given('an employee reports a credible immediate threat at work', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  const { workforce, employee, assessor } = workforceScenario.employeeRelationsActors();
  const manager = {
    ...employee, principal: {
      ...employee.principal,
      id: workforceScenario.employeeProfileDetails.managerId as typeof employee.principal.id,
      permissions: ['workforce.urgent_safety.escalate'],
    },
  };
  expect(await workforce.escalateUrgentSafetyConcern(manager, incident)).toEqual({ ok: false, error: { code: 'not_found' } });
  const administrator = { ...employee, principal: { ...employee.principal, permissions: ['workforce.urgent_safety.designate'] } };
  expect(await workforce.designateUrgentSafetyResponder(administrator, { responderPrincipalId: assessor.principal.id })).toEqual({
    ok: true, value: true,
  });
});

When('the manager recognizes the immediate risk', async ({ workforceScenario }) => {
  const { workforce, employee } = workforceScenario.employeeRelationsActors();
  expect(await workforce.escalateUrgentSafetyConcern(employee, incident)).toEqual({ ok: false, error: { code: 'forbidden' } });
  const manager = {
    ...employee, principal: {
      ...employee.principal,
      id: workforceScenario.employeeProfileDetails.managerId as typeof employee.principal.id,
      permissions: ['workforce.urgent_safety.escalate'],
    },
  };
  const result = await workforce.escalateUrgentSafetyConcern(manager, incident);
  if (!result.ok) throw new Error('Expected the urgent alert to reach the configured channel');
  alertIds.set(workforceScenario, result.value);
});

Then('the manager promptly contacts the designated urgent-response channel', async ({ workforceScenario }) => {
  const { workforce, employee, assessor } = workforceScenario.employeeRelationsActors();
  const responder = { ...assessor, principal: { ...assessor.principal, permissions: ['workforce.urgent_safety.respond'] } };
  expect(await workforce.listUrgentSafetyAlerts(responder, {})).toEqual({
    ok: true, value: [expect.objectContaining({ alertId: alertIds.get(workforceScenario), receivedAt: employee.now })],
  });
  expect(await workforce.listUrgentSafetyAlerts({
    ...responder, principal: { ...responder.principal, id: employee.principal.id },
  }, {})).toEqual({ ok: true, value: [] });
  expect(await workforce.listUrgentSafetyAlerts({
    ...responder, organizationId: randomUUID() as typeof responder.organizationId,
  }, {})).toEqual({ ok: true, value: [] });
});

Then('the manager shares only the information needed to address the risk', async ({ workforceScenario }) => {
  const { workforce, employee, assessor } = workforceScenario.employeeRelationsActors();
  const responder = { ...assessor, principal: { ...assessor.principal, permissions: ['workforce.urgent_safety.respond'] } };
  expect(await workforce.listUrgentSafetyAlerts(responder, {})).toEqual({
    ok: true,
    value: [{
      alertId: alertIds.get(workforceScenario), receivedAt: employee.now,
      immediateRisk: incident.immediateRisk, location: incident.location,
    }],
  });
});
