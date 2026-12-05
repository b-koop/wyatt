import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import { Given, When, Then } from '../../support/fixtures';

const recordedEndsOn = '2027-12-31';
const proposedEndsOn = '2027-09-30';
const reason = 'An earlier project close has been proposed.';

Given('an authorized administrator has a proposed end date with a reason', async ({ workforceScenario }) => {
  await workforceScenario.prepareAgreementRenewalTerms(recordedEndsOn);
});

When('the administrator records the proposed termination', async ({ workforceScenario }) => {
  const agreementTermId = workforceScenario.renewalTerms?.employeeTermId;
  if (!agreementTermId) throw new Error('Expected the recorded agreement terms');
  const input = { agreementTermId, proposedEndsOn, reason };
  expect(await workforceScenario.proposeAgreementTermination(input, false)).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  expect(await workforceScenario.proposeAgreementTermination({ ...input, agreementTermId: randomUUID() })).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  expect(await workforceScenario.proposeAgreementTermination({ ...input, reason: '  ' })).toEqual({
    ok: false, error: { code: 'invalid_input' },
  });
  expect(await workforceScenario.proposeAgreementTermination({ ...input, proposedEndsOn: '2027-02-29' })).toEqual({
    ok: false, error: { code: 'invalid_input' },
  });
  const proposal = await workforceScenario.proposeAgreementTermination(input);
  if (!proposal.ok) throw new Error('Expected a recorded termination proposal');
  workforceScenario.agreementTerminationProposalId = proposal.value;
});

Then('the proposed end date is distinguishable from a completed termination; notice, final payment, or access actions remain subject to applicable rules or policy.', async ({ workforceScenario }) => {
  expect(await workforceScenario.readAgreementTerminationProposal('unauthorized')).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  expect(await workforceScenario.readAgreementTerminationProposal('other_organization')).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  expect(await workforceScenario.readAgreementTerminationProposal()).toEqual({
    ok: true,
    value: {
      proposalId: workforceScenario.agreementTerminationProposalId,
      agreementTermId: workforceScenario.renewalTerms?.employeeTermId,
      recordedEndsOn, proposedEndsOn, reason, status: 'proposed',
      notice: 'pending_policy_review', finalPayment: 'pending_policy_review', access: 'pending_policy_review',
    },
  });
  expect(await workforceScenario.workerStatusHistory()).toEqual({ ok: true, value: [] });
});

const noticeText = 'We propose ending the engagement early. Contact the contracting team to discuss the proposed date.';

Given('a contractor receives notice that an engagement may end', async ({ workforceScenario }) => {
  await workforceScenario.prepareAgreementRenewalTerms(recordedEndsOn);
  const agreementTermId = workforceScenario.renewalTerms?.contractorTermId;
  if (!agreementTermId) throw new Error('Expected a recorded contractor term');
  const proposal = await workforceScenario.proposeAgreementTermination({ agreementTermId, proposedEndsOn, reason });
  if (!proposal.ok) throw new Error('Expected a contractor termination proposal');
  workforceScenario.agreementTerminationProposalId = proposal.value;

  expect(await workforceScenario.publishContractorTerminationNotice(noticeText)).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  expect(await workforceScenario.linkContractorAccount()).toEqual({ ok: true, value: true });
  expect(await workforceScenario.readOwnContractorTerminationNotice()).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.publishContractorTerminationNotice(noticeText, false)).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  expect(await workforceScenario.publishContractorTerminationNotice(noticeText)).toEqual({ ok: true, value: true });
  expect(await workforceScenario.publishContractorTerminationNotice('Replacement notice text')).toEqual({
    ok: false, error: { code: 'conflict' },
  });
});

When('the contractor reviews the notice', async ({ workforceScenario }) => {
  expect(await workforceScenario.readOwnContractorTerminationNotice('unlinked')).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  expect(await workforceScenario.readOwnContractorTerminationNotice('other_organization')).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  expect(await workforceScenario.readOwnContractorTerminationNotice()).toMatchObject({
    ok: true, value: { noticeText, recordedEndsOn, proposedEndsOn },
  });
});

Then('the notice is distinguishable from a completed legal determination; applicable notice, payment, or dispute rights remain subject to the agreement or law.', async ({ workforceScenario }) => {
  expect(await workforceScenario.readOwnContractorTerminationNotice()).toEqual({
    ok: true, value: {
      proposalId: workforceScenario.agreementTerminationProposalId,
      noticeText, recordedEndsOn, proposedEndsOn, terminationStatus: 'proposed',
      noticeRights: 'requires_assessment', paymentRights: 'requires_assessment', disputeRights: 'requires_assessment',
    },
  });
  expect(await workforceScenario.readAgreementTerminationProposal()).toMatchObject({
    ok: true, value: { reason, status: 'proposed', recordedEndsOn, proposedEndsOn },
  });
});
