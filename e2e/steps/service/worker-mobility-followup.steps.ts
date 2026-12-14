import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import { Given, When, Then } from '../../support/fixtures';

const reportedPlans = {
  destinationCountry: 'DE', workLocation: 'Berlin', startsOn: '2027-05-10', endsOn: '2027-05-30',
  workPattern: 'Remote work during normal weekday hours',
};
const requests = new WeakMap<object, { proposalId: string; owner: ExecutionContext }>();

Given('a worker has submitted a cross-border work request, with no status update received', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  const { workforce, employee, assessor } = workforceScenario.employeeRelationsActors();
  const owner = {
    ...assessor, principal: { ...assessor.principal, id: randomUUID() as ExecutionContext['principal']['id'],
      permissions: ['workforce.cross_border_work.intake'] },
  };
  const registrar = { ...assessor, principal: { ...assessor.principal, permissions: ['workforce.cross_border_work.intake'] } };
  expect(await workforce.recordWorkerMobilityArrangement(registrar, {
    workerPrincipalId: employee.principal.id, engagementModel: 'employee', entityReference: 'UK office',
    originCountry: 'GB', intakeOwnerPrincipalId: owner.principal.id,
  })).toEqual({ ok: true, value: true });
  const administrator = { ...assessor, principal: { ...assessor.principal, permissions: ['workforce.cross_border_work.designate'] } };
  for (const country of ['GB', 'DE']) {
    for (const topic of ['payroll', 'tax', 'social_security', 'immigration', 'employment'] as const) {
      expect(await workforce.designateLocalWorkReviewOwner(administrator, { country, topic, reviewerPrincipalId: randomUUID() }))
        .toEqual({ ok: true, value: true });
    }
  }
  const submitted = await workforce.submitWorkerMobilityRequest(employee, reportedPlans);
  if (!submitted.ok) throw new Error('Expected a submitted mobility request');
  expect(await workforce.listWorkerMobilityFollowups(owner, {})).toEqual({ ok: true, value: [] });
  requests.set(workforceScenario, { proposalId: submitted.value, owner });
});

When('the worker asks for an update', async ({ workforceScenario }) => {
  const stored = requests.get(workforceScenario);
  if (!stored) throw new Error('Expected a submitted mobility request');
  const { workforce, employee, assessor } = workforceScenario.employeeRelationsActors();
  const input = { proposalId: stored.proposalId };
  expect(await workforce.requestWorkerMobilityFollowup(assessor, input)).toEqual({ ok: false, error: { code: 'not_found' } });
  const expected = { ok: true, value: { ...input, intakeOwnerPrincipalId: stored.owner.principal.id, requestedAt: employee.now } };
  expect(await workforce.requestWorkerMobilityFollowup(employee, input)).toEqual(expected);
  expect(await workforce.requestWorkerMobilityFollowup({
    ...employee, now: new Date(employee.now.getTime() + 1000),
  }, input)).toEqual(expected);
});

Then('the request is linked to a responsible organizational contact for follow-up; no legal conclusion or approval is implied by the status request.', async ({ workforceScenario }) => {
  const stored = requests.get(workforceScenario);
  if (!stored) throw new Error('Expected a submitted mobility request');
  const { workforce, employee, assessor } = workforceScenario.employeeRelationsActors();
  const input = { proposalId: stored.proposalId };
  expect(await workforce.listWorkerMobilityFollowups(stored.owner, {})).toEqual({
    ok: true, value: [{ ...input, intakeOwnerPrincipalId: stored.owner.principal.id, requestedAt: employee.now }],
  });
  expect(await workforce.listWorkerMobilityFollowups({
    ...assessor, principal: { ...assessor.principal, permissions: ['workforce.cross_border_work.intake'] },
  }, {})).toEqual({ ok: true, value: [] });
  expect(await workforce.getOwnWorkerMobilityRequest(employee, input)).toEqual({
    ok: true, value: {
      reportedPlans, status: 'pending_local_review',
      guidance: 'Wait for organizational and qualified local review. This request does not grant permission to work from this location.',
    },
  });
});
