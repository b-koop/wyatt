import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { CrossBorderWorkProposalInput } from '@wyatt/workforce';
import { Given, When, Then } from '../../support/fixtures';

const reported = {
  workerReference: 'Worker-201', workLocation: 'Berlin', originCountry: 'GB', destinationCountry: 'DE',
  startsOn: '2027-05-10', endsOn: '2027-05-30',
};
const variants = [
  { facts: { ...reported, entityReference: null, engagementModel: 'employee' }, blockers: ['legal_entity_unconfirmed'] },
  { facts: { ...reported, entityReference: 'UK-Operations', engagementModel: null }, blockers: ['engagement_model_unconfirmed'] },
  { facts: { ...reported, entityReference: null, engagementModel: null }, blockers: ['legal_entity_unconfirmed', 'engagement_model_unconfirmed'] },
] satisfies { facts: CrossBorderWorkProposalInput; blockers: string[] }[];
const cases = new WeakMap<object, { reviewerId: ExecutionContext['principal']['id']; proposalIds: string[] }>();

Given('a proposed arrangement has no confirmed legal employer or locally appropriate engagement model', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  const reviewerId = randomUUID() as ExecutionContext['principal']['id'];
  const { workforce, assessor } = workforceScenario.employeeRelationsActors();
  expect(await workforce.designateLocalWorkReviewOwner({
    ...assessor, principal: { ...assessor.principal, permissions: ['workforce.cross_border_work.designate'] },
  }, { country: reported.destinationCountry, topic: 'employment', reviewerPrincipalId: reviewerId })).toEqual({ ok: true, value: true });
  cases.set(workforceScenario, { reviewerId, proposalIds: [] });
});

When('people operations reviews its readiness', async ({ workforceScenario }) => {
  const state = cases.get(workforceScenario);
  if (!state) throw new Error('Expected a local classification reviewer');
  const { workforce, assessor } = workforceScenario.employeeRelationsActors();
  const intake = { ...assessor, principal: { ...assessor.principal, permissions: ['workforce.cross_border_work.intake'] } };
  for (const { facts } of variants) {
    const result = await workforce.recordCrossBorderWorkProposal(intake, facts);
    if (!result.ok) throw new Error('Expected an incomplete proposal to be recorded for classification');
    state.proposalIds.push(result.value);
  }
});

Then('the arrangement remains blocked from being represented as ready to start; a qualified local reviewer is asked to assess the facts, including applicable classification tests.', async ({ workforceScenario }) => {
  const state = cases.get(workforceScenario);
  if (!state) throw new Error('Expected recorded work proposals');
  const { workforce, assessor } = workforceScenario.employeeRelationsActors();
  const intake = { ...assessor, principal: { ...assessor.principal, permissions: ['workforce.cross_border_work.intake'] } };
  const reviewer = { ...assessor, principal: { ...assessor.principal, id: state.reviewerId, permissions: ['workforce.cross_border_work.review'] } };
  expect(state.proposalIds).toHaveLength(variants.length);
  for (const [index, proposalId] of state.proposalIds.entries()) {
    const { facts, blockers } = variants[index]!;
    const expected = {
      ok: true, value: {
        facts, status: 'blocked_pending_classification', blockers,
        tasks: [{
          country: reported.destinationCountry, topic: 'employment', reviewerPrincipalId: state.reviewerId,
          question: expect.stringContaining('applicable local worker-classification tests'),
        }],
      },
    };
    expect(await workforce.getCrossBorderWorkReview(intake, { proposalId })).toEqual(expected);
    expect(await workforce.getCrossBorderWorkReview(reviewer, { proposalId })).toEqual(expected);
  }
});
