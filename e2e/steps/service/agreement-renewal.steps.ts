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
