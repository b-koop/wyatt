import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import { Given, When, Then } from '../../support/fixtures';

const message = 'The witness statement includes the names of employees involved.';
const requests = new WeakMap<object, { concernId: string; evidenceId: string; requester: ExecutionContext; response?: unknown }>();
const unavailable = { ok: false, error: { code: 'not_found' } };

Given('a staff member has no authorized role in a confidential case', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  expect(await workforceScenario.designateEmployeeConcernContact()).toEqual({ ok: true, value: true });
  const concern = await workforceScenario.submitEmployeeManagerConcern('I need to report sensitive conduct.');
  if (!concern.ok) throw new Error('Expected a recorded concern');
  const evidence = await workforceScenario.addEmployeeManagerConcernEvidence(message);
  if (!evidence.ok) throw new Error('Expected recorded evidence');
  const { workforce, employee, assessor } = workforceScenario.employeeRelationsActors();
  const requester: ExecutionContext = {
    ...employee, principal: { ...employee.principal, id: randomUUID() as ExecutionContext['principal']['id'], permissions: [] },
  };
  const input = { concernId: concern.value, evidenceId: evidence.value.evidenceId };
  const handler = { ...assessor, principal: { ...assessor.principal, permissions: ['workforce.employee_manager_concern.triage'] } };
  expect(await workforce.getEmployeeManagerConcernEvidence(handler, input)).toEqual({
    ok: true, value: { evidenceId: input.evidenceId, message },
  });
  requests.set(workforceScenario, { ...input, requester });
});

When('the staff member requests the evidence file', async ({ workforceScenario }) => {
  const request = requests.get(workforceScenario);
  if (!request) throw new Error('Expected a request for case evidence');
  const { workforce } = workforceScenario.employeeRelationsActors();
  request.response = await workforce.getEmployeeManagerConcernEvidence(request.requester, {
    concernId: request.concernId, evidenceId: request.evidenceId,
  });
});

Then('access is denied', async ({ workforceScenario }) => {
  expect(requests.get(workforceScenario)?.response).toEqual(unavailable);
});

Then('the denial does not reveal the evidence or identities of people involved', async ({ workforceScenario }) => {
  const request = requests.get(workforceScenario);
  if (!request) throw new Error('Expected a denied request for case evidence');
  const { workforce, assessor } = workforceScenario.employeeRelationsActors();
  const triagePermissions = ['workforce.employee_manager_concern.triage'];
  const input = { concernId: request.concernId, evidenceId: request.evidenceId };
  const unassigned = { ...request.requester, principal: { ...request.requester.principal, permissions: triagePermissions } };
  const otherOrganization = {
    ...assessor, organizationId: randomUUID() as ExecutionContext['organizationId'],
    principal: { ...assessor.principal, permissions: triagePermissions },
  };
  for (const actor of [request.requester, unassigned, otherOrganization]) {
    expect(await workforce.getEmployeeManagerConcernEvidence(actor, input)).toEqual(unavailable);
    expect(await workforce.getEmployeeManagerConcernEvidence(actor, { ...input, evidenceId: randomUUID() })).toEqual(unavailable);
  }
});
