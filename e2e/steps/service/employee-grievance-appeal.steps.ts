import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import { Given, When, Then } from '../../support/fixtures';

const grounds = 'The decision did not take account of the approved shift swap.';
const newEvidence = 'I have since found the written confirmation from scheduling.';
const appeals = new WeakMap<object, { grievanceId: string; reviewerId: string }>();

Given('an employee appeals a grievance outcome', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  expect(await workforceScenario.designateEmployeeConcernContact()).toEqual({ ok: true, value: true });
  const reviewerId = randomUUID();
  expect(await workforceScenario.designateEmployeeConcernContact(reviewerId)).toEqual({ ok: true, value: true });
  const grievance = await workforceScenario.submitEmployeeGrievance('I asked for a review of changes to my shift.');
  if (!grievance.ok) throw new Error('Expected a recorded grievance');
  const { workforce, assessor, employee } = workforceScenario.employeeRelationsActors();
  const handler = { ...assessor, principal: { ...assessor.principal, permissions: ['workforce.employee_grievance.outcome.manage'] } };
  const grievanceId = grievance.value;
  const input = { grievanceId, grounds, newEvidence };
  expect(await workforce.recordEmployeeGrievanceOutcome(handler, {
    grievanceId, decision: 'not_upheld', appealRoute: 'Contact the People Operations appeals inbox.',
    privateSanction: 'Confidential disciplinary record for a separate employee.',
  })).toEqual({ ok: true, value: true });
  expect(await workforce.submitEmployeeGrievanceAppeal(employee, input)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforce.publishEmployeeGrievanceOutcome(handler, { grievanceId })).toEqual({ ok: true, value: true });
  expect(await workforce.submitEmployeeGrievanceAppeal(employee, input)).toEqual({ ok: true, value: true });
  appeals.set(workforceScenario, { grievanceId, reviewerId });
});

When('the case handler assigns an appeal reviewer', async ({ workforceScenario }) => {
  const appeal = appeals.get(workforceScenario);
  if (!appeal) throw new Error('Expected a submitted appeal');
  const { workforce, assessor } = workforceScenario.employeeRelationsActors();
  const handler = { ...assessor, principal: { ...assessor.principal, permissions: ['workforce.employee_grievance.appeal.assign'] } };
  const input = { grievanceId: appeal.grievanceId, reviewerPrincipalId: appeal.reviewerId };
  expect(await workforce.assignEmployeeGrievanceAppeal(assessor, input)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforce.assignEmployeeGrievanceAppeal(handler, { ...input, reviewerPrincipalId: assessor.principal.id })).toEqual({
    ok: false, error: { code: 'conflict' },
  });
  expect(await workforce.assignEmployeeGrievanceAppeal(handler, input)).toEqual({ ok: true, value: true });
});

Then('the reviewer has not previously decided the grievance', async ({ workforceScenario }) => {
  const appeal = appeals.get(workforceScenario);
  if (!appeal) throw new Error('Expected an assigned appeal');
  const { workforce, assessor } = workforceScenario.employeeRelationsActors();
  const priorDecisionMaker = {
    ...assessor, principal: {
      ...assessor.principal, permissions: ['workforce.employee_grievance.appeal.assign', 'workforce.employee_grievance.appeal.review'],
    },
  };
  expect(await workforce.getEmployeeGrievanceAppealForReview(priorDecisionMaker, { grievanceId: appeal.grievanceId })).toEqual({
    ok: false, error: { code: 'not_found' },
  });
});

Then('the appeal can consider the stated grounds, including any relevant new evidence', async ({ workforceScenario }) => {
  const appeal = appeals.get(workforceScenario);
  if (!appeal) throw new Error('Expected an assigned appeal');
  const { workforce, assessor } = workforceScenario.employeeRelationsActors();
  const reviewer = {
    ...assessor, principal: {
      ...assessor.principal, id: appeal.reviewerId as typeof assessor.principal.id,
      permissions: ['workforce.employee_grievance.appeal.review'],
    },
  };
  expect(await workforce.getEmployeeGrievanceAppealForReview(reviewer, { grievanceId: appeal.grievanceId })).toEqual({
    ok: true, value: { grievanceId: appeal.grievanceId, grounds, newEvidence, originalDecision: 'not_upheld' },
  });
  expect(await workforce.getEmployeeGrievanceAppealForReview({
    ...reviewer, organizationId: randomUUID() as typeof reviewer.organizationId,
  }, { grievanceId: appeal.grievanceId })).toEqual({ ok: false, error: { code: 'not_found' } });
});
