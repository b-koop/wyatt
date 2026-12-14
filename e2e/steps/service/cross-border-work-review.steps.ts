import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { CrossBorderWorkProposalInput, DesignateLocalWorkReviewOwnerInput } from '@wyatt/workforce';
import { Given, When, Then } from '../../support/fixtures';

const facts: CrossBorderWorkProposalInput = {
  workerReference: 'Worker-109', engagementModel: 'employee', entityReference: 'UK-Operations',
  originCountry: 'GB', destinationCountry: 'DE', workLocation: 'Berlin',
  startsOn: '2027-05-10', endsOn: '2027-05-30',
};
const topics = ['payroll', 'tax', 'social_security', 'immigration', 'employment'] as const;
const proposals = new WeakMap<object, { owners: DesignateLocalWorkReviewOwnerInput[]; proposalId?: string }>();

function withPermissions(context: ExecutionContext, permissions: string[], id = context.principal.id): ExecutionContext {
  return { ...context, principal: { ...context.principal, id, permissions } };
}

Given('a proposed work arrangement identifies the worker, engagement model, employing or contracting entity, destination, work location, plus intended dates', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  const owners = [facts.originCountry, facts.destinationCountry].flatMap(country => topics.map(topic => ({
    country, topic, reviewerPrincipalId: randomUUID(),
  })));
  proposals.set(workforceScenario, { owners });
});

When('people operations records the arrangement for review', async ({ workforceScenario }) => {
  const proposal = proposals.get(workforceScenario);
  if (!proposal) throw new Error('Expected a proposed work arrangement');
  const { workforce, employee, assessor } = workforceScenario.employeeRelationsActors();
  const intake = withPermissions(assessor, ['workforce.cross_border_work.intake']);
  const administrator = withPermissions(assessor, ['workforce.cross_border_work.designate']);
  expect(await workforce.recordCrossBorderWorkProposal(employee, facts)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforce.recordCrossBorderWorkProposal(intake, facts)).toEqual({ ok: false, error: { code: 'conflict' } });
  for (const owner of proposal.owners) {
    expect(await workforce.designateLocalWorkReviewOwner(administrator, owner)).toEqual({ ok: true, value: true });
  }
  const recorded = await workforce.recordCrossBorderWorkProposal(intake, facts);
  if (!recorded.ok) throw new Error('Expected the complete review routing to be recorded');
  proposal.proposalId = recorded.value;
});

Then('the record shows reported facts, jurisdictions needing assessment, unresolved questions; it routes payroll, tax, social-security, immigration, employment questions to qualified owners, without presenting the arrangement as legally approved.', async ({ workforceScenario }) => {
  const proposal = proposals.get(workforceScenario);
  if (!proposal?.proposalId) throw new Error('Expected a recorded work arrangement');
  const { workforce, assessor } = workforceScenario.employeeRelationsActors();
  const request = { proposalId: proposal.proposalId };
  expect(await workforce.getCrossBorderWorkReview(withPermissions(assessor, ['workforce.cross_border_work.intake']), request)).toEqual({
    ok: true, value: {
      facts, status: 'pending_local_review',
      tasks: expect.arrayContaining(proposal.owners.map(owner => ({ ...owner, question: expect.any(String) }))),
    },
  });
  const owner = proposal.owners[0];
  const reviewer = withPermissions(assessor, ['workforce.cross_border_work.review'], owner.reviewerPrincipalId as ExecutionContext['principal']['id']);
  expect(await workforce.getCrossBorderWorkReview(reviewer, request)).toEqual({
    ok: true, value: { facts, status: 'pending_local_review', tasks: [{ ...owner, question: 'What local payroll and reporting obligations apply?' }] },
  });
  expect(await workforce.getCrossBorderWorkReview(withPermissions(assessor, ['workforce.cross_border_work.review']), request)).toEqual({
    ok: false, error: { code: 'not_found' },
  });
});
