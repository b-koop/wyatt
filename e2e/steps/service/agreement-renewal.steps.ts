import { expect } from '@playwright/test';
import { Given, When, Then } from '../../support/fixtures';

const recordedEndsOn = '2027-06-30';
const proposedEndsOn = '2027-12-31';
const reminderOn = '2027-06-15';

Given('an employee or contractor agreement has a stated end date', async ({ workforceScenario }) => {
  await workforceScenario.prepareAgreementRenewalTerms(recordedEndsOn);
});

When('a people operations administrator reviews the agreement for renewal', async ({ workforceScenario }) => {
  const terms = workforceScenario.renewalTerms;
  if (!terms) throw new Error('Expected recorded agreement end dates');
  const input = { agreementTermId: terms.employeeTermId, proposedEndsOn, reminderOn };
  expect(await workforceScenario.reviewAgreementRenewal(input, 'unauthorized')).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  expect(await workforceScenario.reviewAgreementRenewal(input, 'other_organization')).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  expect(await workforceScenario.reviewAgreementRenewal({ ...input, proposedEndsOn: '2027-02-29' })).toEqual({
    ok: false, error: { code: 'invalid_input' },
  });
  expect(await workforceScenario.reviewAgreementRenewal(input)).toEqual({
    ok: true, value: {
      reviewId: expect.any(String), agreementTermId: terms.employeeTermId, recordedEndsOn, proposedEndsOn,
      reminderOn, renewalStatus: 'not_confirmed',
    },
  });
});

Then('the recorded end date is distinguishable from proposed renewal terms; an administrative reminder does not imply continuation.', async ({ workforceScenario }) => {
  const terms = workforceScenario.renewalTerms;
  if (!terms) throw new Error('Expected recorded agreement end dates');
  for (const agreementTermId of [terms.employeeTermId, terms.contractorTermId]) {
    expect(await workforceScenario.reviewAgreementRenewal({ agreementTermId, reminderOn })).toEqual({
      ok: true, value: {
        reviewId: expect.any(String), agreementTermId, recordedEndsOn, proposedEndsOn: null,
        reminderOn, renewalStatus: 'not_confirmed',
      },
    });
  }
});

Given('a contractor engagement has a stated end date', async ({ workforceScenario }) => {
  await workforceScenario.prepareAgreementRenewalTerms(recordedEndsOn);
  const agreementTermId = workforceScenario.renewalTerms?.contractorTermId;
  if (!agreementTermId) throw new Error('Expected the recorded contractor term');
  const proposal = await workforceScenario.reviewAgreementRenewal({ agreementTermId, proposedEndsOn, reminderOn });
  if (!proposal.ok) throw new Error('Expected a contractor renewal proposal');
  workforceScenario.contractorRenewalProposalId = proposal.value.reviewId;

  expect(await workforceScenario.publishContractorRenewalProposal(proposal.value.reviewId)).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  expect(await workforceScenario.linkContractorAccount()).toEqual({ ok: true, value: true });
  expect(await workforceScenario.readOwnContractorRenewalProposal()).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.publishContractorRenewalProposal(proposal.value.reviewId, false)).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  const reminderOnly = await workforceScenario.reviewAgreementRenewal({ agreementTermId, reminderOn });
  if (!reminderOnly.ok) throw new Error('Expected the reminder-only review');
  expect(await workforceScenario.publishContractorRenewalProposal(reminderOnly.value.reviewId)).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  expect(await workforceScenario.publishContractorRenewalProposal(proposal.value.reviewId)).toEqual({ ok: true, value: true });
});

When('the contractor reviews a proposed renewal', async ({ workforceScenario }) => {
  expect(await workforceScenario.readOwnContractorRenewalProposal('unlinked')).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  expect(await workforceScenario.readOwnContractorRenewalProposal('other_organization')).toEqual({
    ok: false, error: { code: 'not_found' },
  });
});

Then('the proposed renewal is distinguishable from the current agreement; renewal or continuation is not implied by the review alone.', async ({ workforceScenario }) => {
  const agreementTermId = workforceScenario.renewalTerms?.contractorTermId;
  if (!agreementTermId) throw new Error('Expected the recorded contractor term');
  expect(await workforceScenario.readOwnContractorRenewalProposal()).toEqual({
    ok: true, value: {
      reviewId: workforceScenario.contractorRenewalProposalId, agreementTermId,
      recordedEndsOn, proposedEndsOn, renewalStatus: 'not_confirmed',
    },
  });
  expect(await workforceScenario.reviewAgreementRenewal({ agreementTermId })).toMatchObject({
    ok: true, value: { recordedEndsOn, proposedEndsOn: null, renewalStatus: 'not_confirmed' },
  });
});
