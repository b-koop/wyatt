import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import { Given, When, Then } from '../../support/fixtures';

const country = 'DE';
const topic = 'employment';
const handoffs = new WeakMap<object, { proposalId: string; reviewerId: ExecutionContext['principal']['id']; responseDueAt: Date }>();

function actor(context: ExecutionContext, permission: string, id = context.principal.id): ExecutionContext {
  return { ...context, principal: { ...context.principal, id, permissions: ['workforce.cross_border_work.' + permission] } };
}

Given('a proposed cross-border arrangement is awaiting a named local reviewer', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  const { workforce, assessor } = workforceScenario.employeeRelationsActors();
  const reviewerId = randomUUID() as ExecutionContext['principal']['id'];
  for (const jurisdiction of ['GB', country]) {
    for (const area of ['payroll', 'tax', 'social_security', 'immigration', 'employment'] as const) {
      expect(await workforce.designateLocalWorkReviewOwner(actor(assessor, 'designate'), {
        country: jurisdiction, topic: area, reviewerPrincipalId: jurisdiction === country && area === topic ? reviewerId : randomUUID(),
      })).toEqual({ ok: true, value: true });
    }
  }
  const intake = actor(assessor, 'intake');
  const proposal = await workforce.recordCrossBorderWorkProposal(intake, {
    workerReference: 'Worker-401', engagementModel: 'employee', entityReference: 'UK-Operations', originCountry: 'GB',
    destinationCountry: country, workLocation: 'Berlin', startsOn: '2027-05-10', endsOn: '2027-05-30',
  });
  if (!proposal.ok) throw new Error('Expected a proposed arrangement with local review tasks');
  const responseDueAt = new Date(intake.now.getTime() + 86_400_000);
  expect(await workforce.updateLocalWorkReviewHandoff(intake, {
    action: 'schedule', proposalId: proposal.value, country, topic, responseDueAt,
  })).toEqual({ ok: true, value: true });
  handoffs.set(workforceScenario, { proposalId: proposal.value, reviewerId, responseDueAt });
});

When('the review response deadline passes without a decision', async ({ workforceScenario }) => {
  const handoff = handoffs.get(workforceScenario);
  if (!handoff) throw new Error('Expected a scheduled review task');
  const { workforce, assessor, employee } = workforceScenario.employeeRelationsActors();
  const intake = actor(assessor, 'intake');
  expect(await workforce.listOverdueLocalWorkReviews(intake, {})).toEqual({ ok: true, value: [] });
  expect(await workforce.listOverdueLocalWorkReviews({ ...actor(employee, 'intake'), now: handoff.responseDueAt }, {}))
    .toEqual({ ok: true, value: [] });
  expect(await workforce.listOverdueLocalWorkReviews({ ...intake, now: handoff.responseDueAt }, {})).toEqual({
    ok: true, value: [{ proposalId: handoff.proposalId, country, topic, reviewerPrincipalId: handoff.reviewerId, responseDueAt: handoff.responseDueAt }],
  });
});

Then('the arrangement remains visibly pending, not treated as approved; the responsible people operations owner receives an escalation, with reassignment available.', async ({ workforceScenario }) => {
  const handoff = handoffs.get(workforceScenario);
  if (!handoff) throw new Error('Expected an overdue review task');
  const { workforce, assessor } = workforceScenario.employeeRelationsActors();
  const intake = { ...actor(assessor, 'intake'), now: handoff.responseDueAt };
  const replacement = randomUUID() as ExecutionContext['principal']['id'];
  const nextDeadline = new Date(handoff.responseDueAt.getTime() + 86_400_000);
  const key = { proposalId: handoff.proposalId, country, topic };
  const request = { ...key, action: 'reassign', reviewerPrincipalId: replacement, responseDueAt: nextDeadline } as const;
  expect(await workforce.getCrossBorderWorkReview(intake, { proposalId: handoff.proposalId })).toMatchObject({
    ok: true, value: { status: 'pending_local_review', tasks: expect.arrayContaining([expect.objectContaining({ reviewerPrincipalId: handoff.reviewerId })]) },
  });
  expect(await workforce.updateLocalWorkReviewHandoff(intake, request)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforce.designateLocalWorkReviewOwner(actor(intake, 'designate'), {
    country, topic, reviewerPrincipalId: replacement,
  })).toEqual({ ok: true, value: true });
  expect(await workforce.updateLocalWorkReviewHandoff(intake, request)).toEqual({ ok: true, value: true });
  expect(await workforce.listOverdueLocalWorkReviews(intake, {})).toEqual({ ok: true, value: [] });

  const response = { ...key, action: 'respond', response: 'Confirm the legal employer before any start date.' } as const;
  expect(await workforce.updateLocalWorkReviewHandoff(actor(intake, 'review', handoff.reviewerId), response))
    .toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforce.updateLocalWorkReviewHandoff(actor(intake, 'review', replacement), response)).toEqual({ ok: true, value: true });
  expect(await workforce.listOverdueLocalWorkReviews({ ...intake, now: nextDeadline }, {})).toEqual({ ok: true, value: [] });
  expect(await workforce.getCrossBorderWorkReview(intake, { proposalId: handoff.proposalId })).toMatchObject({
    ok: true, value: { status: 'pending_local_review', tasks: expect.arrayContaining([expect.objectContaining({ reviewerPrincipalId: replacement, response: response.response })]) },
  });
});
