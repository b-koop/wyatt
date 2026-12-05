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

Given('a contractor receives proposed terms for an engagement', async ({ workforceScenario }) => {
  await workforceScenario.prepareContractorAgreementProposal();
  expect(await workforceScenario.publishContractorAgreementTerms()).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.linkContractorAccount()).toEqual({ ok: true, value: true });
  expect(await workforceScenario.readOwnContractorAgreementTerms()).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.publishContractorAgreementTerms(false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforceScenario.publishContractorAgreementTerms()).toEqual({ ok: true, value: true });
  expect(await workforceScenario.publishContractorAgreementTerms()).toEqual({ ok: true, value: true });
});

When('the contractor reviews the scope alongside the compensation terms', async ({ workforceScenario }) => {
  const { scope, compensation } = workforceScenario.contractorAgreementDraftInput;
  expect(await workforceScenario.readOwnContractorAgreementTerms()).toMatchObject({
    ok: true, value: { scope, compensation },
  });
  expect(await workforceScenario.readOwnContractorAgreementTerms('unlinked')).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.readOwnContractorAgreementTerms('other_organization')).toEqual({ ok: false, error: { code: 'not_found' } });
});

Then('the contractor can identify whether a decision or response is pending; any signature sequence or effective date remains to be established.', async ({ workforceScenario }) => {
  expect(await workforceScenario.readOwnContractorAgreementTerms()).toEqual({
    ok: true, value: {
      ...workforceScenario.contractorAgreementDraftInput,
      draftId: expect.any(String), responseStatus: 'awaiting_contractor', signatureSequence: 'unknown', effectiveDate: 'unknown',
    },
  });

  expect(await workforceScenario.recordContractorAgreementDraft(workforceScenario.contractorAgreementDraftInput)).toMatchObject({ ok: true });
  expect(await workforceScenario.configureContractorAgreementApprovalPolicy()).toMatchObject({ ok: true });
  expect(await workforceScenario.publishContractorAgreementTerms()).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.readOwnContractorAgreementTerms()).toEqual({ ok: false, error: { code: 'not_found' } });
});

const amendmentChanges = {
  scope: 'Prepare the inventory reconciliation report and document exceptions.',
  compensation: { amountMinor: 150075, currency: 'USD', paymentBasis: 'Upon delivery of the report' },
};

Given('the parties identify a proposed change to scope or compensation', async ({ workforceScenario }) => {
  await workforceScenario.prepareContractorAgreementProposal();
  expect(await workforceScenario.proposeContractorAgreementAmendment(amendmentChanges)).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  expect(await workforceScenario.linkContractorAccount()).toEqual({ ok: true, value: true });
  expect(await workforceScenario.publishContractorAgreementTerms()).toEqual({ ok: true, value: true });
});

When('a people operations administrator prepares the change for review', async ({ workforceScenario }) => {
  expect(await workforceScenario.proposeContractorAgreementAmendment(amendmentChanges, false)).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  const { scope, compensation } = workforceScenario.contractorAgreementDraftInput;
  expect(await workforceScenario.proposeContractorAgreementAmendment({ scope, compensation })).toEqual({
    ok: false, error: { code: 'invalid_input' },
  });
  expect(await workforceScenario.proposeContractorAgreementAmendment(amendmentChanges)).toEqual({
    ok: true, value: expect.any(String),
  });
});

Then('the proposed change is distinguished from the existing terms; approval or signature requirements remain subject to the agreement under applicable law, as does effective timing.', async ({ workforceScenario }) => {
  expect(await workforceScenario.readContractorAgreementAmendment('unauthorized')).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  expect(await workforceScenario.readContractorAgreementAmendment('other_organization')).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  const { scope, compensation } = workforceScenario.contractorAgreementDraftInput;
  expect(await workforceScenario.readContractorAgreementAmendment()).toEqual({
    ok: true, value: {
      amendmentId: expect.any(String), draftId: expect.any(String),
      existingTerms: { scope, compensation }, proposedChanges: amendmentChanges, status: 'proposed',
      approvalRequirement: 'requires_assessment', signatureRequirement: 'requires_assessment', effectiveTiming: 'unknown',
    },
  });
  expect(await workforceScenario.readOwnContractorAgreementTerms()).toMatchObject({
    ok: true, value: { scope, compensation },
  });
});
