import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import { Given, When, Then } from '../../support/fixtures';

const reportedPlans = {
  destinationCountry: 'DE', workLocation: 'Berlin', startsOn: '2027-05-10', endsOn: '2027-05-30',
  workPattern: 'Remote work during normal weekday hours',
};
const requests = new WeakMap<object, string>();

Given('a worker has an existing work arrangement, with plans to work physically from another country for stated dates', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  const { workforce, employee, assessor } = workforceScenario.employeeRelationsActors();
  const intake = { ...assessor, principal: { ...assessor.principal, permissions: ['workforce.cross_border_work.intake'] } };
  expect(await workforce.submitWorkerMobilityRequest(employee, reportedPlans)).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforce.recordWorkerMobilityArrangement(intake, {
    workerPrincipalId: employee.principal.id, engagementModel: 'employee', entityReference: 'Existing UK employer',
    originCountry: 'GB', intakeOwnerPrincipalId: intake.principal.id,
  })).toEqual({ ok: true, value: true });
  const administrator = { ...assessor, principal: { ...assessor.principal, permissions: ['workforce.cross_border_work.designate'] } };
  for (const country of ['GB', 'DE']) {
    for (const topic of ['payroll', 'tax', 'social_security', 'immigration', 'employment'] as const) {
      expect(await workforce.designateLocalWorkReviewOwner(administrator, { country, topic, reviewerPrincipalId: randomUUID() }))
        .toEqual({ ok: true, value: true });
    }
  }
});

When('the worker submits the destination, dates, plus expected work pattern for review', async ({ workforceScenario }) => {
  const { workforce, employee } = workforceScenario.employeeRelationsActors();
  const supplied = { ...reportedPlans, entityReference: 'Caller-supplied replacement', engagementModel: 'contractor' };
  const result = await workforce.submitWorkerMobilityRequest(employee, supplied);
  if (!result.ok) throw new Error('Expected the worker mobility request to be submitted');
  requests.set(workforceScenario, result.value);
});

Then('the request shows that it awaits organizational, qualified local review; the worker is told not to treat it as permission to work from that location.', async ({ workforceScenario }) => {
  const proposalId = requests.get(workforceScenario);
  if (!proposalId) throw new Error('Expected a submitted worker mobility request');
  const { workforce, employee, assessor } = workforceScenario.employeeRelationsActors();
  expect(await workforce.getOwnWorkerMobilityRequest(employee, { proposalId })).toEqual({
    ok: true, value: {
      reportedPlans, status: 'pending_local_review',
      guidance: 'Wait for organizational and qualified local review. This request does not grant permission to work from this location.',
    },
  });
  expect(await workforce.getOwnWorkerMobilityRequest(assessor, { proposalId })).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforce.getOwnWorkerMobilityRequest({
    ...employee, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, { proposalId })).toEqual({ ok: false, error: { code: 'not_found' } });

  const intake = { ...assessor, principal: { ...assessor.principal, permissions: ['workforce.cross_border_work.intake'] } };
  const review = await workforce.getCrossBorderWorkReview(intake, { proposalId });
  if (!review.ok) throw new Error('Expected the review tasks to be created with the request');
  expect(review.value).toMatchObject({
    status: 'pending_local_review', facts: { ...reportedPlans, originCountry: 'GB', engagementModel: 'employee', entityReference: 'Existing UK employer' },
  });
  expect(review.value.tasks).toHaveLength(10);
});
