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

const secondAmendmentChanges = {
  scope: 'Prepare the inventory reconciliation report and conduct a follow-up count.',
  compensation: amendmentChanges.compensation,
};

Given('a contractor receives two amendments with overlapping terms', async ({ workforceScenario }) => {
  await workforceScenario.prepareContractorAgreementProposal();
  expect(await workforceScenario.linkContractorAccount()).toEqual({ ok: true, value: true });
  expect(await workforceScenario.publishContractorAgreementTerms()).toEqual({ ok: true, value: true });

  const first = await workforceScenario.proposeContractorAgreementAmendment(amendmentChanges);
  const second = await workforceScenario.proposeContractorAgreementAmendment(secondAmendmentChanges);
  if (!first.ok || !second.ok) throw new Error('Expected both contractor amendment proposals');
  const pair = { firstAmendmentId: first.value, secondAmendmentId: second.value };
  workforceScenario.contractorAmendmentPair = pair;

  expect(await workforceScenario.publishContractorAgreementAmendment(first.value, false)).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  expect(await workforceScenario.publishContractorAgreementAmendment(first.value)).toEqual({ ok: true, value: true });
  expect(await workforceScenario.compareOwnContractorAgreementAmendments(pair)).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  expect(await workforceScenario.publishContractorAgreementAmendment(second.value)).toEqual({ ok: true, value: true });
});

When('the contractor compares the proposed amendments', async ({ workforceScenario }) => {
  const pair = workforceScenario.contractorAmendmentPair;
  if (!pair) throw new Error('Expected published contractor amendments');
  expect(await workforceScenario.compareOwnContractorAgreementAmendments(pair, 'unlinked')).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  expect(await workforceScenario.compareOwnContractorAgreementAmendments(pair, 'other_organization')).toEqual({
    ok: false, error: { code: 'not_found' },
  });
});

Then('the conflicting terms alongside their versions are identifiable for review; neither amendment is treated as controlling solely because it is newer.', async ({ workforceScenario }) => {
  const pair = workforceScenario.contractorAmendmentPair;
  if (!pair) throw new Error('Expected published contractor amendments');
  const { scope, compensation } = workforceScenario.contractorAgreementDraftInput;
  expect(await workforceScenario.compareOwnContractorAgreementAmendments(pair)).toEqual({
    ok: true, value: {
      amendments: [
        { amendmentId: pair.firstAmendmentId, draftId: expect.any(String), existingTerms: { scope, compensation }, proposedChanges: amendmentChanges },
        { amendmentId: pair.secondAmendmentId, draftId: expect.any(String), existingTerms: { scope, compensation }, proposedChanges: secondAmendmentChanges },
      ],
      conflictingTerms: ['scope'],
      precedence: 'undetermined',
    },
  });
  expect(await workforceScenario.compareOwnContractorAgreementAmendments({
    firstAmendmentId: pair.secondAmendmentId, secondAmendmentId: pair.firstAmendmentId,
  })).toMatchObject({
    ok: true, value: { amendments: [{ amendmentId: pair.secondAmendmentId }, { amendmentId: pair.firstAmendmentId }], precedence: 'undetermined' },
  });
});

Given('the organization has agreed the engagement scope; commercial terms are set', async ({ workforceScenario }) => {
  await workforceScenario.confirmContractorEngagementDetails();
  await workforceScenario.createContractorProfile();
  expect(await workforceScenario.linkContractorAccount()).toEqual({ ok: true, value: true });
});

When('an authorized administrator prepares the agreement', async ({ workforceScenario }) => {
  const input = workforceScenario.contractorAgreementDraftInput;
  expect(await workforceScenario.recordContractorAgreementDraft(input, false))
    .toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforceScenario.recordContractorAgreementDraft(input)).toMatchObject({ ok: true });
  expect(await workforceScenario.readContractorAgreementDraft())
    .toMatchObject({ ok: true, value: { ...input, status: 'draft' } });
  expect(await workforceScenario.readOwnContractorAgreementTerms())
    .toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.publishContractorAgreementTerms()).toEqual({ ok: true, value: true });
});

Then('the contractor can review the proposed terms before accepting them', async ({ workforceScenario }) => {
  expect(await workforceScenario.readOwnContractorAgreementTerms()).toEqual({
    ok: true, value: {
      ...workforceScenario.contractorAgreementDraftInput,
      draftId: expect.any(String),
      responseStatus: 'awaiting_contractor',
      signatureSequence: 'unknown',
      effectiveDate: 'unknown',
    },
  });
  expect(await workforceScenario.readOwnContractorAgreementTerms('unlinked'))
    .toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.readOwnContractorAgreementTerms('other_organization'))
    .toEqual({ ok: false, error: { code: 'not_found' } });
});

Given('the required signatures remain outstanding from one or both parties', async ({ workforceScenario }) => {
  await workforceScenario.prepareContractorAgreementProposal();
  expect(await workforceScenario.linkContractorAccount()).toEqual({ ok: true, value: true });
  for (const viewer of ['administrator', 'contractor'] as const) {
    expect(await workforceScenario.readContractorAgreementStatus(viewer))
      .toEqual({ ok: false, error: { code: 'not_found' } });
  }
  expect(await workforceScenario.publishContractorAgreementTerms()).toEqual({ ok: true, value: true });
});

When('either party checks the agreement status', async ({ workforceScenario }) => {
  const contractor = await workforceScenario.readContractorAgreementStatus('contractor');
  expect(contractor).toMatchObject({ ok: true });
  expect(await workforceScenario.readContractorAgreementStatus('administrator')).toEqual(contractor);
});

Then('the outstanding signature or next responsible party is identifiable', async ({ workforceScenario }) => {
  expect(await workforceScenario.readContractorAgreementStatus('contractor')).toEqual({
    ok: true, value: { draftId: expect.any(String), responseStatus: 'awaiting_contractor', nextResponsibleParty: 'contractor' },
  });
  for (const viewer of ['unlinked', 'other_organization'] as const) {
    expect(await workforceScenario.readContractorAgreementStatus(viewer))
      .toEqual({ ok: false, error: { code: 'not_found' } });
  }
});
