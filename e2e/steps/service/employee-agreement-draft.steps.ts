import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import { Given, When, Then } from '../../support/fixtures';
import type { WorkforceScenario } from '../../support/workforce-scenario';

const draftTerms = {
  proposedRole: 'Inventory coordinator',
  workLocation: 'South office',
  proposedTerms: 'Proposed schedule of 35 hours per week, with responsibilities listed in the role description.',
};

Given('a people operations administrator needs an employee agreement for a stated work location', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
});

When('the administrator records worker details, role, location, then proposed terms', async ({ workforceScenario }) => {
  const { employeeProfileId } = workforceScenario;
  if (!employeeProfileId) throw new Error('Expected a recorded employee profile');
  const input = { employeeProfileId, ...draftTerms };
  expect(await workforceScenario.recordEmployeeAgreementDraft(input, false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforceScenario.recordEmployeeAgreementDraft({ ...input, employeeProfileId: randomUUID() })).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  expect(await workforceScenario.recordEmployeeAgreementDraft({ ...input, workLocation: ' ' })).toEqual({
    ok: false, error: { code: 'invalid_input' },
  });
  expect(await workforceScenario.recordEmployeeAgreementDraft(input)).toEqual({ ok: true, value: expect.any(String) });
});

Then('the agreement is available for review before it is sent or signed', async ({ workforceScenario }) => {
  expect(await workforceScenario.readEmployeeAgreementDraft('progress_only')).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  expect(await workforceScenario.readEmployeeAgreementDraft('other_organization')).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  expect(await workforceScenario.readEmployeeAgreementDraft()).toEqual({
    ok: true, value: {
      ...draftTerms, agreementId: workforceScenario.employeeAgreementId, employeeProfileId: workforceScenario.employeeProfileId,
      status: 'draft',
    },
  });
  expect(await workforceScenario.readEmployeeAgreementProgress()).toEqual({
    ok: true, value: {
      agreementId: workforceScenario.employeeAgreementId, employeeProfileId: workforceScenario.employeeProfileId,
      reviewStatus: 'preparing', responseStatus: 'unknown', revision: 1,
    },
  });
});

Given('an employee receives proposed agreement terms', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  const { employeeProfileId } = workforceScenario;
  if (!employeeProfileId) throw new Error('Expected a linked employee profile');
  expect(await workforceScenario.recordEmployeeAgreementDraft({ employeeProfileId, ...draftTerms })).toMatchObject({ ok: true });
  expect(await workforceScenario.readOwnEmployeeAgreementTerms()).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.publishEmployeeAgreementTerms(false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforceScenario.publishEmployeeAgreementTerms()).toEqual({ ok: true, value: true });
  expect(await workforceScenario.publishEmployeeAgreementTerms()).toEqual({ ok: true, value: true });
});

When('the employee reviews the terms', async ({ workforceScenario }) => {
  expect(await workforceScenario.readOwnEmployeeAgreementTerms('unlinked')).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.readOwnEmployeeAgreementTerms('other_organization')).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.readOwnEmployeeAgreementTerms()).toMatchObject({ ok: true, value: draftTerms });
});

Then('the employee can identify whether the agreement awaits their decision; the agreement governs signature sequence, while applicable law governs legal effect.', async ({ workforceScenario }) => {
  expect(await workforceScenario.readOwnEmployeeAgreementTerms()).toEqual({
    ok: true, value: {
      ...draftTerms, agreementId: workforceScenario.employeeAgreementId, responseStatus: 'awaiting_response',
      signatureSequence: 'governed_by_agreement', legalEffect: 'requires_assessment',
    },
  });
  expect(await workforceScenario.readEmployeeAgreementProgress()).toMatchObject({
    ok: true, value: { reviewStatus: 'preparing', responseStatus: 'awaiting_response', revision: 2 },
  });

  const { employeeProfileId } = workforceScenario;
  if (!employeeProfileId) throw new Error('Expected a linked employee profile');
  expect(await workforceScenario.recordEmployeeAgreementDraft({ employeeProfileId, ...draftTerms })).toMatchObject({ ok: true });
  expect(await workforceScenario.configureContractorAgreementApprovalPolicy('contracts.employee_agreement.send')).toMatchObject({ ok: true });
  expect(await workforceScenario.publishEmployeeAgreementTerms()).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.readOwnEmployeeAgreementTerms()).toEqual({ ok: false, error: { code: 'not_found' } });
});

Given("an employee's stated work location changes before the agreement is finalized", async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  const { employeeProfileId, employeeProfileDetails: { workLocation } } = workforceScenario;
  if (!employeeProfileId) throw new Error('Expected a recorded employee profile');
  expect(await workforceScenario.recordEmployeeAgreementDraft({ ...draftTerms, employeeProfileId, workLocation })).toMatchObject({
    ok: true,
  });
  expect(await workforceScenario.reviewEmployeeAgreementLocation()).toMatchObject({
    ok: true, value: { draftWorkLocation: workLocation, currentWorkLocation: workLocation, status: 'no_location_change' },
  });
  expect(await workforceScenario.changeEmployeeAgreementWorkLocation()).toMatchObject({
    ok: true, value: { workLocation: workforceScenario.assignmentChange.workLocation },
  });
});

When('a people operations administrator reviews the agreement', async ({ workforceScenario }) => {
  expect(await workforceScenario.reviewEmployeeAgreementLocation('unauthorized')).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  expect(await workforceScenario.reviewEmployeeAgreementLocation('other_organization')).toEqual({
    ok: false, error: { code: 'not_found' },
  });
});

Then('the administrator can identify that location-specific terms may need review; correction steps, approval requirements, or signature process remain to be established.', async ({ workforceScenario }) => {
  const { employeeProfileDetails: { workLocation }, assignmentChange } = workforceScenario;
  expect(await workforceScenario.reviewEmployeeAgreementLocation()).toEqual({
    ok: true, value: {
      agreementId: workforceScenario.employeeAgreementId,
      draftWorkLocation: workLocation, currentWorkLocation: assignmentChange.workLocation,
      status: 'location_terms_review_required', correctionSteps: 'unknown', approvalRequirement: 'unknown', signatureProcess: 'unknown',
    },
  });
  expect(await workforceScenario.readEmployeeAgreementDraft()).toMatchObject({
    ok: true, value: { status: 'draft', workLocation, proposedTerms: draftTerms.proposedTerms },
  });
  expect(await workforceScenario.readEmployeeAgreementProgress()).toMatchObject({
    ok: true, value: { reviewStatus: 'preparing', responseStatus: 'unknown', revision: 1 },
  });
});

Given('an employee agreement has a named party alongside a reviewed version', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  const { employeeProfileId } = workforceScenario;
  if (!employeeProfileId) throw new Error('Expected a linked employee profile');
  const draft = await workforceScenario.recordEmployeeAgreementDraft({ employeeProfileId, ...draftTerms });
  if (!draft.ok) throw new Error('Expected a recorded employee agreement draft');
  expect(await workforceScenario.recordEmployeeAgreementProgress({
    agreementId: draft.value, expectedRevision: 1, reviewStatus: 'reviewed',
  })).toMatchObject({ ok: true });
  expect(await workforceScenario.configureContractorAgreementApprovalPolicy('contracts.employee_agreement.send')).toMatchObject({ ok: true });
});

When('a people operations administrator prepares it for signature', async ({ workforceScenario }) => {
  expect(await workforceScenario.sendApprovedEmployeeAgreement()).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.approveEmployeeAgreementVersion()).toMatchObject({ ok: true, value: { requestDecision: 'approved' } });
  expect(await workforceScenario.sendApprovedEmployeeAgreement(undefined, false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforceScenario.sendApprovedEmployeeAgreement(randomUUID())).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.sendApprovedEmployeeAgreement(undefined, true, randomUUID())).toEqual({
    ok: false, error: { code: 'conflict' },
  });
  expect(await workforceScenario.readOwnEmployeeAgreementTerms()).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.sendApprovedEmployeeAgreement()).toMatchObject({ ok: true });
});

Then('the identified signer is clear, as is the version presented; this check does not represent the agreement as signed or legally valid.', async ({ workforceScenario }) => {
  expect(await workforceScenario.sendApprovedEmployeeAgreement()).toEqual({
    ok: true, value: {
      agreementId: workforceScenario.employeeAgreementId,
      employeeProfileId: workforceScenario.employeeProfileId,
      signerPrincipalId: workforceScenario.employeeAgreementSignerPrincipalId,
      signatureStatus: 'awaiting_signature', legalEffect: 'requires_assessment',
    },
  });
  expect(await workforceScenario.readOwnEmployeeAgreementTerms()).toMatchObject({
    ok: true, value: { ...draftTerms, agreementId: workforceScenario.employeeAgreementId, responseStatus: 'awaiting_response' },
  });
  expect(await workforceScenario.readOwnEmployeeAgreementTerms('unlinked')).toEqual({ ok: false, error: { code: 'not_found' } });
});

const signatureName = 'Taylor Example';

async function prepareRequestedEmployeeSignature(workforceScenario: WorkforceScenario, withDeadline = false) {
  await workforceScenario.prepareOwnEmployeeProfile();
  const { employeeProfileId } = workforceScenario;
  if (!employeeProfileId) throw new Error('Expected a linked employee profile');
  const responseDeadline = withDeadline ? workforceScenario.employeeAgreementResponseDeadline : undefined;
  const draft = await workforceScenario.recordEmployeeAgreementDraft({ employeeProfileId, ...draftTerms, responseDeadline });
  if (!draft.ok) throw new Error('Expected a recorded employee agreement draft');
  expect(await workforceScenario.recordEmployeeAgreementProgress({
    agreementId: draft.value, expectedRevision: 1, reviewStatus: 'reviewed',
  })).toMatchObject({ ok: true });
  expect(await workforceScenario.configureContractorAgreementApprovalPolicy('contracts.employee_agreement.send')).toMatchObject({ ok: true });
  expect(await workforceScenario.approveEmployeeAgreementVersion()).toMatchObject({ ok: true, value: { requestDecision: 'approved' } });
  expect(await workforceScenario.sendApprovedEmployeeAgreement()).toMatchObject({ ok: true, value: { signatureStatus: 'awaiting_signature' } });
  expect(await workforceScenario.readOwnEmployeeAgreementTerms()).toMatchObject({
    ok: true, value: { agreementId: draft.value, proposedTerms: draftTerms.proposedTerms },
  });
}

Given('an employee has reviewed the identified agreement version', async ({ workforceScenario }) => {
  await prepareRequestedEmployeeSignature(workforceScenario);
});

When('the employee completes the requested signature', async ({ workforceScenario }) => {
  expect(await workforceScenario.signEmployeeAgreement(signatureName, 'unlinked')).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.signEmployeeAgreement(signatureName, 'other_organization')).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.signEmployeeAgreement(signatureName, 'employee', randomUUID())).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  expect(await workforceScenario.signEmployeeAgreement(' ')).toEqual({ ok: false, error: { code: 'invalid_input' } });

  const receipt = await workforceScenario.signEmployeeAgreement(signatureName);
  expect(receipt).toMatchObject({ ok: true, value: { status: 'signed' } });
  expect(await workforceScenario.signEmployeeAgreement(signatureName)).toEqual(receipt);
  expect(await workforceScenario.signEmployeeAgreement('Different Name')).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.declineEmployeeAgreement()).toEqual({ ok: false, error: { code: 'conflict' } });
});

Then('the recorded response identifies the signed version alongside signing status; the record does not by itself establish enforceability or the agreement\'s effective date.', async ({ workforceScenario }) => {
  expect(await workforceScenario.readOwnEmployeeAgreementSignature('unlinked')).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.readOwnEmployeeAgreementSignature()).toEqual({
    ok: true, value: {
      agreementId: workforceScenario.employeeAgreementId, signerPrincipalId: workforceScenario.employeeAgreementSignerPrincipalId,
      signatureName, signedAt: expect.any(Date), status: 'signed', legalEffect: 'requires_assessment', effectiveDate: 'unknown',
    },
  });
  expect(await workforceScenario.readOwnEmployeeAgreementTerms()).toMatchObject({
    ok: true, value: { agreementId: workforceScenario.employeeAgreementId, responseStatus: 'response_received' },
  });
  expect(await workforceScenario.readEmployeeAgreementProgress()).toMatchObject({
    ok: true, value: { reviewStatus: 'reviewed', responseStatus: 'response_received', revision: 4 },
  });
});

Given('an employee has received an unsigned proposed agreement', async ({ workforceScenario }) => {
  await prepareRequestedEmployeeSignature(workforceScenario);
  expect(await workforceScenario.readOwnEmployeeAgreementSignature()).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.readOwnEmployeeAgreementDecline()).toEqual({ ok: false, error: { code: 'not_found' } });
});

When('the employee declines to sign it', async ({ workforceScenario }) => {
  expect(await workforceScenario.declineEmployeeAgreement('unlinked')).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.declineEmployeeAgreement('other_organization')).toEqual({ ok: false, error: { code: 'not_found' } });
  const response = await workforceScenario.declineEmployeeAgreement();
  expect(response).toMatchObject({ ok: true, value: { status: 'declined' } });
  expect(await workforceScenario.declineEmployeeAgreement()).toEqual(response);
  expect(await workforceScenario.signEmployeeAgreement(signatureName)).toEqual({ ok: false, error: { code: 'conflict' } });
});

Then("the agreement is not presented as signed by that employee; the employer's next action or any offer consequences remain to be established.", async ({ workforceScenario }) => {
  expect(await workforceScenario.readOwnEmployeeAgreementDecline('unlinked')).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.readOwnEmployeeAgreementDecline()).toEqual({
    ok: true, value: {
      agreementId: workforceScenario.employeeAgreementId, signerPrincipalId: workforceScenario.employeeAgreementSignerPrincipalId,
      declinedAt: expect.any(Date), status: 'declined', employerNextAction: 'unknown', offerConsequences: 'unknown',
    },
  });
  expect(await workforceScenario.readOwnEmployeeAgreementSignature()).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.readEmployeeAgreementProgress()).toMatchObject({
    ok: true, value: { reviewStatus: 'reviewed', responseStatus: 'response_received', revision: 4 },
  });
});

Given('an employee attempts to sign an agreement electronically', async ({ workforceScenario }) => {
  await prepareRequestedEmployeeSignature(workforceScenario);
  expect(await workforceScenario.readOwnEmployeeAgreementSignatureFailure()).toEqual({
    ok: false, error: { code: 'not_found' },
  });
});

When('the signature process reports a failure', async ({ workforceScenario }) => {
  expect(await workforceScenario.reportEmployeeAgreementSignatureFailure('technical_failure', 'unlinked')).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  expect(await workforceScenario.reportEmployeeAgreementSignatureFailure('technical_failure', 'other_organization')).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  const report = await workforceScenario.reportEmployeeAgreementSignatureFailure('technical_failure');
  expect(report).toMatchObject({ ok: true, value: { attemptStatus: 'failed' } });
  expect(await workforceScenario.reportEmployeeAgreementSignatureFailure('technical_failure')).toEqual(report);
  expect(await workforceScenario.reportEmployeeAgreementSignatureFailure('timed_out')).toEqual({
    ok: false, error: { code: 'conflict' },
  });
});

Then('the employee can distinguish the failed attempt from a completed signature; a retry or alternate signing route is not assumed.', async ({ workforceScenario }) => {
  expect(await workforceScenario.readOwnEmployeeAgreementSignatureFailure('unlinked')).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  expect(await workforceScenario.readOwnEmployeeAgreementSignatureFailure()).toEqual({
    ok: true, value: {
      agreementId: workforceScenario.employeeAgreementId, attemptId: workforceScenario.employeeSignatureAttemptId,
      failureCode: 'technical_failure', reportedAt: expect.any(Date), attemptStatus: 'failed',
      retryAvailability: 'unknown', alternateSigningRoute: 'unknown',
    },
  });
  expect(await workforceScenario.readOwnEmployeeAgreementSignature()).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.readEmployeeAgreementProgress()).toMatchObject({
    ok: true, value: { responseStatus: 'awaiting_response', revision: 3 },
  });
});

Given('an employee receives an offer with a stated response deadline', async ({ workforceScenario }) => {
  await prepareRequestedEmployeeSignature(workforceScenario, true);
  expect(await workforceScenario.readOwnEmployeeAgreementTerms()).toMatchObject({
    ok: true, value: { responseDeadline: workforceScenario.employeeAgreementResponseDeadline, deadlineStatus: 'within_deadline' },
  });
});

When('the employee views the offer after that deadline', async ({ workforceScenario }) => {
  const deadline = workforceScenario.employeeAgreementResponseDeadline;
  const lastOnDeadline = new Date(`${deadline}T23:59:59.999Z`);
  const afterDeadline = new Date(lastOnDeadline.getTime() + 1);
  expect(await workforceScenario.readOwnEmployeeAgreementTerms('employee', lastOnDeadline)).toMatchObject({
    ok: true, value: { responseDeadline: deadline, deadlineStatus: 'within_deadline' },
  });
  expect(await workforceScenario.readOwnEmployeeAgreementTerms('unlinked', afterDeadline)).toEqual({
    ok: false, error: { code: 'not_found' },
  });
});

Then("the offer's stated deadline is distinguishable from its recorded status; expiration does not imply a universal legal outcome.", async ({ workforceScenario }) => {
  const responseDeadline = workforceScenario.employeeAgreementResponseDeadline;
  const afterDeadline = new Date(new Date(`${responseDeadline}T23:59:59.999Z`).getTime() + 1);
  expect(await workforceScenario.readOwnEmployeeAgreementTerms('employee', afterDeadline)).toEqual({
    ok: true, value: {
      ...draftTerms, agreementId: workforceScenario.employeeAgreementId, responseDeadline,
      deadlineStatus: 'past_deadline', responseStatus: 'awaiting_response',
      signatureSequence: 'governed_by_agreement', legalEffect: 'requires_assessment',
    },
  });
  expect(await workforceScenario.readEmployeeAgreementProgress()).toMatchObject({
    ok: true, value: { responseStatus: 'awaiting_response', revision: 3 },
  });
});

const proposedAmendedTerms = 'Proposed schedule of 37.5 hours per week, with responsibilities listed in the role description.';

Given('an employee has an existing agreement alongside a proposed amendment', async ({ workforceScenario }) => {
  await prepareRequestedEmployeeSignature(workforceScenario);
  expect(await workforceScenario.proposeEmployeeAgreementAmendment(proposedAmendedTerms)).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  expect(await workforceScenario.signEmployeeAgreement(signatureName)).toMatchObject({ ok: true });
  expect(await workforceScenario.proposeEmployeeAgreementAmendment(proposedAmendedTerms, false)).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  const proposal = await workforceScenario.proposeEmployeeAgreementAmendment(proposedAmendedTerms);
  if (!proposal.ok) throw new Error('Expected a proposed employee agreement amendment');
  expect(await workforceScenario.readOwnEmployeeAgreementAmendment()).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.publishEmployeeAgreementAmendment()).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.approveEmployeeAgreementVersion(proposal.value)).toMatchObject({
    ok: true, value: { requestDecision: 'approved' },
  });
  expect(await workforceScenario.publishEmployeeAgreementAmendment(false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforceScenario.publishEmployeeAgreementAmendment()).toEqual({ ok: true, value: true });
});

When('the employee reviews the amendment', async ({ workforceScenario }) => {
  expect(await workforceScenario.readOwnEmployeeAgreementAmendment('unlinked')).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.readOwnEmployeeAgreementAmendment('other_organization')).toEqual({
    ok: false, error: { code: 'not_found' },
  });
});

Then('the proposed terms are distinguishable from the existing agreement; the amendment is not presented as effective solely because it was prepared.', async ({ workforceScenario }) => {
  expect(await workforceScenario.readOwnEmployeeAgreementAmendment()).toEqual({
    ok: true, value: {
      agreementId: workforceScenario.employeeAgreementId, amendmentId: workforceScenario.employeeAgreementAmendmentId,
      existingTerms: draftTerms.proposedTerms, proposedTerms: proposedAmendedTerms,
      status: 'proposed', effectiveTiming: 'unknown', legalEffect: 'requires_assessment',
    },
  });
  expect(await workforceScenario.readOwnEmployeeAgreementTerms()).toMatchObject({
    ok: true, value: { proposedTerms: draftTerms.proposedTerms, responseStatus: 'response_received' },
  });
  expect(await workforceScenario.readOwnEmployeeAgreementSignature()).toMatchObject({
    ok: true, value: { agreementId: workforceScenario.employeeAgreementId, status: 'signed' },
  });
});

const gbEmploymentFacts = {
  jurisdiction: 'great_britain', coverageConfirmed: true, employmentStartsOn: '2027-01-04',
} as const;
const gbWorkLocation = 'London, England';

Given('an employee is engaged in Great Britain', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  const { employeeProfileId } = workforceScenario;
  if (!employeeProfileId) throw new Error('Expected a recorded employee profile');
  expect(await workforceScenario.recordEmployeeAgreementDraft({ ...draftTerms, workLocation: gbWorkLocation, employeeProfileId }))
    .toMatchObject({ ok: true });
});

When('a people operations administrator checks the employment documents', async ({ workforceScenario }) => {
  expect(await workforceScenario.reviewEmployeeWrittenParticulars(gbEmploymentFacts, 'unauthorized')).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  expect(await workforceScenario.reviewEmployeeWrittenParticulars(gbEmploymentFacts, 'other_organization')).toEqual({
    ok: false, error: { code: 'not_found' },
  });
});

Then('the administrator can identify whether the written particulars duty needs to be met by the first day; the agreement workflow does not itself establish legal compliance.', async ({ workforceScenario }) => {
  const recorded = { agreementId: workforceScenario.employeeAgreementId, statedWorkLocation: gbWorkLocation, compliance: 'not_verified' };
  expect(await workforceScenario.reviewEmployeeWrittenParticulars(gbEmploymentFacts)).toEqual({
    ok: true, value: { ...recorded, status: 'principal_statement_due_on_first_day', dueOn: gbEmploymentFacts.employmentStartsOn },
  });
  expect(await workforceScenario.reviewEmployeeWrittenParticulars({ ...gbEmploymentFacts, coverageConfirmed: false })).toEqual({
    ok: true, value: { ...recorded, status: 'scope_review_required' },
  });
  expect(await workforceScenario.reviewEmployeeWrittenParticulars({ ...gbEmploymentFacts, employmentStartsOn: '2020-04-05' })).toEqual({
    ok: true, value: { ...recorded, status: 'scope_review_required' },
  });
  expect(await workforceScenario.reviewEmployeeWrittenParticulars({ ...gbEmploymentFacts, jurisdiction: 'other' })).toEqual({
    ok: true, value: { ...recorded, status: 'outside_review_scope' },
  });
});

Given('the employee has reviewed an agreement required for the employment arrangement', async ({ workforceScenario }) => {
  await prepareRequestedEmployeeSignature(workforceScenario);
  expect(await workforceScenario.readOwnEmployeeAgreementSignature()).toEqual({ ok: false, error: { code: 'not_found' } });
});

When('the employee signs the agreement', async ({ workforceScenario }) => {
  expect(await workforceScenario.signEmployeeAgreement(signatureName)).toMatchObject({
    ok: true, value: { status: 'signed' },
  });
});

Then('the agreement\'s signature status is available to the employee or an authorized administrator', async ({ workforceScenario }) => {
  expect(await workforceScenario.readOwnEmployeeAgreementSignature()).toMatchObject({
    ok: true,
    value: {
      agreementId: workforceScenario.employeeAgreementId,
      signerPrincipalId: workforceScenario.employeeAgreementSignerPrincipalId,
      signatureName,
      signedAt: expect.any(Date),
      status: 'signed',
    },
  });
  expect(await workforceScenario.readOwnEmployeeAgreementSignature('unlinked')).toEqual({ ok: false, error: { code: 'not_found' } });
});
