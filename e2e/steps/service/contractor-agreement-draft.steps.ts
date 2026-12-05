import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import { Given, When, Then } from '../../support/fixtures';

Given('a people operations administrator is preparing a proposed contractor engagement', async ({ workforceScenario }) => {
  await workforceScenario.confirmContractorEngagementDetails();
  await workforceScenario.createContractorProfile();
});

When('the administrator records the parties, scope, plus proposed compensation terms', async ({ workforceScenario }) => {
  const input = workforceScenario.contractorAgreementDraftInput;
  expect(await workforceScenario.recordContractorAgreementDraft(input, false)).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  expect(await workforceScenario.recordContractorAgreementDraft({ ...input, contractorProfileId: randomUUID() })).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  expect(await workforceScenario.recordContractorAgreementDraft({ ...input, compensation: { ...input.compensation, amountMinor: 12.5 } })).toEqual({
    ok: false, error: { code: 'invalid_input' },
  });
  expect(await workforceScenario.recordContractorAgreementDraft(input)).toEqual({ ok: true, value: expect.any(String) });
});

Then('the proposed agreement can be reviewed before it is sent or signed; engagement classification remains subject to the actual relationship under applicable law.', async ({ workforceScenario }) => {
  expect(await workforceScenario.readContractorAgreementDraft('unauthorized')).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  expect(await workforceScenario.readContractorAgreementDraft('other_organization')).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  expect(await workforceScenario.readContractorAgreementDraft()).toEqual({
    ok: true,
    value: {
      ...workforceScenario.contractorAgreementDraftInput,
      draftId: expect.any(String), status: 'draft', classification: 'requires_assessment',
    },
  });
  expect(await workforceScenario.listContractorAgreementApprovalRequests()).toEqual({ ok: true, value: [] });
});
