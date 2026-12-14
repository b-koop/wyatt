import { expect } from '@playwright/test';
import { Given, When, Then } from '../../support/fixtures';

const blocked = { ok: false, error: { code: 'conflict' } };

Given('organizational policy requires approval before an agreement is sent', async ({ workforceScenario }) => {
  await workforceScenario.prepareContractorAgreementProposal();
  expect(await workforceScenario.linkContractorAccount()).toEqual({ ok: true, value: true });
  expect(await workforceScenario.configureContractorAgreementApprovalPolicy()).toMatchObject({ ok: true });
  expect(await workforceScenario.readContractorAgreementApprovalPolicy()).toEqual({
    ok: true, value: { source: 'organization_policy', reviewRequired: true },
  });
  expect(await workforceScenario.publishContractorAgreementTerms()).toEqual(blocked);
});

When('an administrator submits the agreement for review', async ({ workforceScenario }) => {
  expect(await workforceScenario.requestContractorAgreementApproval(false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforceScenario.requestContractorAgreementApproval()).toMatchObject({
    ok: true, value: [{ action: 'contracts.contractor_agreement.send', requestId: expect.any(String), decision: null, actionable: true }],
  });
  expect(await workforceScenario.publishContractorAgreementTerms()).toEqual(blocked);
});

Then('the assigned approver can approve it or return it with a reason', async ({ workforceScenario }) => {
  const pending = await workforceScenario.listContractorAgreementApprovalRequests();
  if (!pending.ok || !pending.value[0]) throw new Error('Expected an assigned approval');
  const reason = 'Clarify who accepts the inventory report before sending.';
  expect(await workforceScenario.decideContractorAgreementApproval(pending.value[0].id, 'approved', 'Ready', false))
    .toMatchObject({ ok: false });
  expect(await workforceScenario.decideContractorAgreementApproval(pending.value[0].id, 'rejected', reason))
    .toMatchObject({ ok: true, value: { requestDecision: 'rejected', reason } });
  expect(await workforceScenario.listContractorAgreementApprovalRequests()).toMatchObject({
    ok: true, value: [{ requestDecision: 'rejected', reasons: [reason] }],
  });
  expect(await workforceScenario.publishContractorAgreementTerms()).toEqual(blocked);
  expect(await workforceScenario.readOwnContractorAgreementTerms()).toEqual({ ok: false, error: { code: 'not_found' } });

  const revised = {
    ...workforceScenario.contractorAgreementDraftInput,
    scope: 'Prepare the inventory report for acceptance by the warehouse lead.',
  };
  expect(await workforceScenario.recordContractorAgreementDraft(revised)).toMatchObject({ ok: true });
  const requested = await workforceScenario.requestContractorAgreementApproval();
  if (!requested.ok || !requested.value[0]) throw new Error('Expected a separate approval for the revised draft');
  const approvalReason = 'The acceptance owner is identified.';
  expect(await workforceScenario.decideContractorAgreementApproval(requested.value[0].requestId, 'approved', approvalReason))
    .toMatchObject({ ok: true, value: { requestDecision: 'approved', reason: approvalReason } });
  expect(await workforceScenario.publishContractorAgreementTerms()).toEqual({ ok: true, value: true });
  expect(await workforceScenario.readOwnContractorAgreementTerms()).toMatchObject({
    ok: true, value: { scope: revised.scope, responseStatus: 'awaiting_contractor' },
  });
});
