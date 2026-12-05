import { expect } from '@playwright/test';
import { Given, When, Then } from '../../support/fixtures';

const description = 'I would like my grievance about shift allocation reviewed.';
const appealRoute = 'Submit an appeal to the People Operations appeals inbox.';
const privateSanction = 'The other employee received a confidential written warning.';
const grievances = new WeakMap<object, string>();

Given('a grievance investigation has reached an outcome', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  expect(await workforceScenario.designateEmployeeConcernContact()).toEqual({ ok: true, value: true });
  const grievance = await workforceScenario.submitEmployeeGrievance(description);
  if (!grievance.ok) throw new Error('Expected a recorded grievance');
  grievances.set(workforceScenario, grievance.value);
  const { workforce, assessor, employee } = workforceScenario.employeeRelationsActors();
  const handler = { ...assessor, principal: { ...assessor.principal, permissions: ['workforce.employee_grievance.outcome.manage'] } };
  expect(await workforce.recordEmployeeGrievanceOutcome(handler, {
    grievanceId: grievance.value, decision: 'upheld', appealRoute, privateSanction,
  })).toEqual({ ok: true, value: true });
  expect(await workforce.getOwnEmployeeGrievanceOutcome(employee, { grievanceId: grievance.value })).toEqual({
    ok: false, error: { code: 'not_found' },
  });
});

When('the case handler sends the decision to the employee who raised it', async ({ workforceScenario }) => {
  const grievanceId = grievances.get(workforceScenario);
  if (!grievanceId) throw new Error('Expected a recorded grievance');
  const { workforce, assessor, employee } = workforceScenario.employeeRelationsActors();
  const handler = { ...assessor, principal: { ...assessor.principal, permissions: ['workforce.employee_grievance.outcome.manage'] } };
  expect(await workforce.publishEmployeeGrievanceOutcome({
    ...handler, principal: { ...handler.principal, id: employee.principal.id },
  }, { grievanceId })).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforce.publishEmployeeGrievanceOutcome(handler, { grievanceId })).toEqual({ ok: true, value: true });
});

Then('the employee receives the decision, including any applicable review or appeal route', async ({ workforceScenario }) => {
  const grievanceId = grievances.get(workforceScenario);
  if (!grievanceId) throw new Error('Expected a published grievance outcome');
  const { workforce, assessor, employee } = workforceScenario.employeeRelationsActors();
  expect(await workforce.getOwnEmployeeGrievanceOutcome(employee, { grievanceId })).toEqual({
    ok: true, value: { decision: 'upheld', appealRoute, publishedAt: employee.now },
  });
  expect(await workforce.getOwnEmployeeGrievanceOutcome(assessor, { grievanceId })).toEqual({
    ok: false, error: { code: 'not_found' },
  });
});

Then('confidential disciplinary details about another person are not disclosed unnecessarily', async ({ workforceScenario }) => {
  const grievanceId = grievances.get(workforceScenario);
  if (!grievanceId) throw new Error('Expected a published grievance outcome');
  const { workforce, assessor, employee } = workforceScenario.employeeRelationsActors();
  expect(await workforce.getOwnEmployeeGrievanceOutcome(employee, { grievanceId })).not.toHaveProperty('value.privateSanction');
  expect(await workforce.getEmployeeGrievanceForAssessment(assessor, { grievanceId })).toEqual({
    ok: true, value: { description, evidence: null, status: 'outcome_published' },
  });
  expect(await workforce.getEmployeeGrievanceForAssessment({
    ...assessor,
    principal: { ...assessor.principal, permissions: [...assessor.principal.permissions, 'workforce.employee_grievance.outcome.private.read'] },
  }, { grievanceId })).toMatchObject({ ok: true, value: { privateSanction } });
});
