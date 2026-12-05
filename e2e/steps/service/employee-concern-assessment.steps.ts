import { expect } from '@playwright/test';
import { Given, When, Then } from '../../support/fixtures';

const informationGathered = 'The case handler reviewed the published rota.';
const remainingGaps = 'The original shift-change message was unavailable.';
const employeeInformationRequest = 'Please send the shift-change message if you still have it.';
const concerns = new WeakMap<object, string>();

Given('a case handler has received a concern but key evidence is unavailable', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  expect(await workforceScenario.designateEmployeeConcernContact()).toEqual({ ok: true, value: true });
  const concern = await workforceScenario.submitEmployeeManagerConcern('My assigned shifts were changed without an explanation.');
  if (!concern.ok) throw new Error('Expected the recorded employee concern');
  concerns.set(workforceScenario, concern.value);
  expect(await workforceScenario.readEmployeeManagerConcernForTriage()).toMatchObject({
    ok: true, value: { concernId: concern.value, evidence: [] },
  });
});

When('the handler records the information gathered, including the remaining gaps', async ({ workforceScenario }) => {
  const concernId = concerns.get(workforceScenario);
  if (!concernId) throw new Error('Expected the recorded employee concern');
  const { workforce, assessor, employee } = workforceScenario.employeeRelationsActors();
  const handler = { ...assessor, principal: { ...assessor.principal, permissions: ['workforce.employee_manager_concern.triage'] } };
  const input = { concernId, informationGathered, remainingGaps };
  expect(await workforce.recordEmployeeConcernAssessment({
    ...handler, principal: { ...handler.principal, id: employee.principal.id },
  }, input)).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforce.recordEmployeeConcernAssessment(handler, input)).toEqual({ ok: true, value: true });
  expect(await workforce.getOwnEmployeeManagerConcern(employee, { concernId })).toMatchObject({
    ok: true, value: { concernId },
  });
  expect(await workforce.getOwnEmployeeManagerConcern(employee, { concernId })).not.toHaveProperty('value.employeeInformationRequest');
  expect(await workforce.recordEmployeeConcernAssessment(handler, { ...input, employeeInformationRequest })).toEqual({
    ok: true, value: true,
  });
});

Then('the case remains under assessment or is marked with an explained outcome', async ({ workforceScenario }) => {
  expect(await workforceScenario.readEmployeeManagerConcernForTriage()).toMatchObject({
    ok: true, value: { assessment: { status: 'under_assessment', informationGathered, remainingGaps } },
  });
});

Then('the employee is told what information is still needed where appropriate', async ({ workforceScenario }) => {
  const result = await workforceScenario.readOwnEmployeeManagerConcern();
  expect(result).toEqual({
    ok: true, value: {
      concernId: concerns.get(workforceScenario),
      contactName: workforceScenario.employeeConcernContact.name,
      contactPrincipalId: workforceScenario.employeeConcernContact.principalId,
      receivedAt: expect.any(Date), intakeStatus: 'received', employeeInformationRequest,
    },
  });
});
