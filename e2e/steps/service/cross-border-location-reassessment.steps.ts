import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { CrossBorderWorkProposalInput } from '@wyatt/workforce';
import { Given, When, Then } from '../../support/fixtures';

const facts: CrossBorderWorkProposalInput = {
  workerReference: 'Worker-302', engagementModel: 'employee', entityReference: 'UK-Operations',
  originCountry: 'GB', destinationCountry: 'DE', workLocation: 'Berlin', workPattern: 'Two weeks onsite',
  startsOn: '2027-05-10', endsOn: '2027-05-30',
};
const change = { destinationCountry: 'FR', workLocation: 'Paris', workPattern: 'One week onsite' };
const topics = ['payroll', 'tax', 'social_security', 'immigration', 'employment'] as const;
const cases = new WeakMap<object, { originalId: string; reviewerId: ExecutionContext['principal']['id']; revisionId?: string }>();

function withPermission(context: ExecutionContext, permission: string): ExecutionContext {
  return { ...context, principal: { ...context.principal, permissions: ['workforce.cross_border_work.' + permission] } };
}

Given('an approved arrangement has an effective date; its planned work country or work pattern changes', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  const { workforce, assessor } = workforceScenario.employeeRelationsActors();
  const administrator = withPermission(assessor, 'designate');
  for (const country of ['GB', 'DE']) {
    for (const topic of topics) {
      expect(await workforce.designateLocalWorkReviewOwner(administrator, { country, topic, reviewerPrincipalId: randomUUID() }))
        .toEqual({ ok: true, value: true });
    }
  }
  const intake = withPermission(assessor, 'intake');
  const proposal = await workforce.recordCrossBorderWorkProposal(intake, facts);
  if (!proposal.ok) throw new Error('Expected a recorded work proposal');
  const approval = { proposalId: proposal.value, approvalReference: 'Local review decision LR-302' };
  expect(await workforce.recordCrossBorderWorkApproval(intake, approval)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforce.recordCrossBorderWorkApproval(withPermission(assessor, 'approval.record'), approval)).toEqual({ ok: true, value: true });
  expect(await workforce.getCrossBorderWorkReview(intake, { proposalId: proposal.value })).toMatchObject({
    ok: true, value: { facts, status: 'approved', approvalReference: approval.approvalReference },
  });
  cases.set(workforceScenario, { originalId: proposal.value, reviewerId: randomUUID() as ExecutionContext['principal']['id'] });
});

When('people operations records the proposed change', async ({ workforceScenario }) => {
  const arrangement = cases.get(workforceScenario);
  if (!arrangement) throw new Error('Expected an approved work arrangement');
  const { workforce, assessor } = workforceScenario.employeeRelationsActors();
  const intake = withPermission(assessor, 'intake');
  const input = { proposalId: arrangement.originalId, ...change };
  expect(await workforce.reassessCrossBorderWork(intake, input)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforce.getCrossBorderWorkReview(intake, { proposalId: arrangement.originalId })).toMatchObject({
    ok: true, value: { status: 'approved' },
  });
  for (const topic of topics) {
    expect(await workforce.designateLocalWorkReviewOwner(withPermission(assessor, 'designate'), {
      country: 'FR', topic, reviewerPrincipalId: topic === 'payroll' ? arrangement.reviewerId : randomUUID(),
    })).toEqual({ ok: true, value: true });
  }
  expect(await workforce.reassessCrossBorderWork({ ...intake, now: new Date(facts.startsOn) }, input)).toEqual({
    ok: false, error: { code: 'conflict' },
  });
  const revision = await workforce.reassessCrossBorderWork(intake, input);
  if (!revision.ok) throw new Error('Expected the reassessment to be routed');
  arrangement.revisionId = revision.value;
  expect(await workforce.reassessCrossBorderWork(intake, input)).toEqual({ ok: false, error: { code: 'conflict' } });
});

Then('the earlier review is marked as needing reassessment; affected local payroll, tax, social-security, immigration, employment owners receive the change for review.', async ({ workforceScenario }) => {
  const arrangement = cases.get(workforceScenario);
  if (!arrangement?.revisionId) throw new Error('Expected a routed reassessment');
  const { workforce, assessor } = workforceScenario.employeeRelationsActors();
  const intake = withPermission(assessor, 'intake');
  expect(await workforce.getCrossBorderWorkReview(intake, { proposalId: arrangement.originalId })).toMatchObject({
    ok: true, value: { facts, status: 'needs_reassessment', reassessmentId: arrangement.revisionId },
  });
  const revision = await workforce.getCrossBorderWorkReview(intake, { proposalId: arrangement.revisionId });
  if (!revision.ok) throw new Error('Expected the revised work proposal');
  expect(revision.value).toMatchObject({
    facts: { ...facts, ...change }, status: 'pending_local_review', supersedesId: arrangement.originalId,
  });
  expect(revision.value).not.toHaveProperty('approvalReference');
  expect(revision.value.tasks.map(({ country, topic }) => [country, topic])).toEqual(
    ['DE', 'FR', 'GB'].flatMap(country => [...topics].sort().map(topic => [country, topic])),
  );
  const reviewer = withPermission({ ...assessor, principal: { ...assessor.principal, id: arrangement.reviewerId } }, 'review');
  expect(await workforce.getCrossBorderWorkReview(reviewer, { proposalId: arrangement.revisionId })).toMatchObject({
    ok: true, value: { facts: { ...facts, ...change }, tasks: [{ country: 'FR', topic: 'payroll' }] },
  });
});
