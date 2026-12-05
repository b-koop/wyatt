import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import { Given, When, Then } from '../../support/fixtures';

const initialPlans = {
  destinationCountry: 'DE', workLocation: 'Berlin', startsOn: '2027-05-10', endsOn: '2027-05-30',
  workPattern: 'Remote work during normal weekday hours',
};
const correctedPlans = { ...initialPlans, workLocation: 'Hamburg', startsOn: '2027-05-15', endsOn: '2027-06-01' };
const response = 'Payroll assessed the original dates.';
const requests = new WeakMap<object, { originalId: string; reviewer: ExecutionContext; correctionId?: string }>();

Given("a mobility request is pending; the worker's planned dates or physical work location changes", async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  const { workforce, employee, assessor } = workforceScenario.employeeRelationsActors();
  const intake = { ...assessor, principal: { ...assessor.principal, permissions: ['workforce.cross_border_work.intake'] } };
  expect(await workforce.recordWorkerMobilityArrangement(intake, {
    workerPrincipalId: employee.principal.id, engagementModel: 'employee', entityReference: 'UK operations',
    originCountry: 'GB', intakeOwnerPrincipalId: intake.principal.id,
  })).toEqual({ ok: true, value: true });
  const administrator = { ...assessor, principal: { ...assessor.principal, permissions: ['workforce.cross_border_work.designate'] } };
  const reviewer: ExecutionContext = {
    ...assessor, principal: { ...assessor.principal, id: randomUUID() as ExecutionContext['principal']['id'],
      permissions: ['workforce.cross_border_work.review'] },
  };
  for (const country of ['GB', 'DE']) {
    for (const topic of ['payroll', 'tax', 'social_security', 'immigration', 'employment'] as const) {
      expect(await workforce.designateLocalWorkReviewOwner(administrator, {
        country, topic, reviewerPrincipalId: country === 'DE' && topic === 'payroll' ? reviewer.principal.id : randomUUID(),
      })).toEqual({ ok: true, value: true });
    }
  }
  const submitted = await workforce.submitWorkerMobilityRequest(employee, initialPlans);
  if (!submitted.ok) throw new Error('Expected a pending mobility request');
  expect(await workforce.updateLocalWorkReviewHandoff(reviewer, {
    proposalId: submitted.value, country: 'DE', topic: 'payroll', action: 'respond', response,
  })).toEqual({ ok: true, value: true });
  requests.set(workforceScenario, { originalId: submitted.value, reviewer });
});

When('the worker submits corrected details', async ({ workforceScenario }) => {
  const request = requests.get(workforceScenario);
  if (!request) throw new Error('Expected a pending mobility request');
  const { workforce, employee, assessor } = workforceScenario.employeeRelationsActors();
  const input = { ...correctedPlans, proposalId: request.originalId };
  expect(await workforce.correctWorkerMobilityRequest(assessor, input)).toEqual({ ok: false, error: { code: 'not_found' } });
  const result = await workforce.correctWorkerMobilityRequest(employee, input);
  if (!result.ok) throw new Error('Expected the corrected mobility request');
  request.correctionId = result.value;
  expect(await workforce.correctWorkerMobilityRequest(employee, input)).toEqual({ ok: false, error: { code: 'conflict' } });
});

Then('the pending review shows corrected details, preserving prior request history; affected reviewers are asked to reassess their decisions.', async ({ workforceScenario }) => {
  const request = requests.get(workforceScenario);
  if (!request?.correctionId) throw new Error('Expected a corrected mobility request');
  const { workforce, employee, assessor } = workforceScenario.employeeRelationsActors();
  expect(await workforce.getOwnWorkerMobilityRequest(employee, { proposalId: request.originalId })).toMatchObject({
    ok: true, value: { status: 'needs_reassessment', reportedPlans: initialPlans, replacementProposalId: request.correctionId },
  });
  expect(await workforce.getOwnWorkerMobilityRequest(employee, { proposalId: request.correctionId })).toMatchObject({
    ok: true, value: { status: 'pending_local_review', reportedPlans: correctedPlans },
  });
  expect(await workforce.getCrossBorderWorkReview(request.reviewer, { proposalId: request.originalId })).toMatchObject({
    ok: true, value: { facts: initialPlans, status: 'needs_reassessment', tasks: [{ country: 'DE', topic: 'payroll', response }] },
  });
  const correctedReview = await workforce.getCrossBorderWorkReview(request.reviewer, { proposalId: request.correctionId });
  expect(correctedReview).toMatchObject({
    ok: true, value: { status: 'pending_local_review', facts: correctedPlans, tasks: [{ country: 'DE', topic: 'payroll' }] },
  });
  expect(correctedReview).not.toHaveProperty('value.tasks.0.response');
  expect(await workforce.recordCrossBorderWorkApproval({
    ...assessor, principal: { ...assessor.principal, permissions: ['workforce.cross_border_work.approval.record'] },
  }, { proposalId: request.originalId, approvalReference: 'Stale approval' })).toEqual({ ok: false, error: { code: 'conflict' } });
});
