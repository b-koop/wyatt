import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import { Given, When, Then } from '../../support/fixtures';
import type { WorkforceScenario } from '../../support/workforce-scenario';

Given('an employee receives enrollment information about a specific plan for a defined period', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  expect(await workforceScenario.publishOwnEmployeeEnrollment(false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforceScenario.publishOwnEmployeeEnrollment(true, true)).toEqual({ ok: false, error: { code: 'invalid_input' } });
  const published = await workforceScenario.publishOwnEmployeeEnrollment();
  if (!published.ok) throw new Error('Expected a published employee enrollment offer');
  workforceScenario.employeeEnrollmentId = published.value;
});

When('the employee reviews the available choices', async ({ workforceScenario }) => {
  expect(await workforceScenario.readOwnEmployeeEnrollment()).toMatchObject({ ok: true });
  expect(await workforceScenario.readOwnEmployeeEnrollment('unlinked')).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.readOwnEmployeeEnrollment('other_organization')).toEqual({ ok: false, error: { code: 'not_found' } });
});

Then('the employee can distinguish the plan options, eligibility terms, plus the election deadline', async ({ workforceScenario }) => {
  const { planName, options, eligibilityTerms, opensOn, electionDeadline } = workforceScenario.enrollmentTerms;
  expect(await workforceScenario.readOwnEmployeeEnrollment()).toMatchObject({
    ok: true, value: { planName, options, eligibilityTerms, opensOn, electionDeadline },
  });
});

Then('the information does not imply coverage beyond the plan documents', async ({ workforceScenario }) => {
  expect(await workforceScenario.readOwnEmployeeEnrollment()).toEqual({
    ok: true,
    value: { enrollmentId: workforceScenario.employeeEnrollmentId, ...workforceScenario.enrollmentTerms },
  });
});

Given('an eligible employee has the required information for an open enrollment event', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  const published = await workforceScenario.publishOwnEmployeeEnrollment(true, false, true);
  if (!published.ok) throw new Error('Expected a published employee enrollment offer');
  workforceScenario.employeeEnrollmentId = published.value;
  expect(await workforceScenario.readOwnEmployeeEnrollment()).toMatchObject({
    ok: true,
    value: { electionTerms: { effectiveOn: workforceScenario.employeeElectionEffectiveOn, confirmationRequired: true } },
  });
});

When('the employee submits a complete election before the stated deadline', async ({ workforceScenario }) => {
  expect(await workforceScenario.submitOwnEmployeeEnrollmentElection('')).toEqual({ ok: false, error: { code: 'invalid_input' } });
  expect(await workforceScenario.submitOwnEmployeeEnrollmentElection('unlisted')).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.submitOwnEmployeeEnrollmentElection('individual', undefined, 15)).toEqual({
    ok: false, error: { code: 'conflict', details: {
      reason: 'deadline_passed', electionDeadline: workforceScenario.enrollmentTerms.electionDeadline, availability: 'unavailable',
    } },
  });
  const election = await workforceScenario.submitOwnEmployeeEnrollmentElection('individual');
  if (!election.ok) throw new Error('Expected an election receipt');
  workforceScenario.employeeElectionId = election.value.electionId;
  expect(await workforceScenario.submitOwnEmployeeEnrollmentElection('waive')).toEqual({ ok: false, error: { code: 'conflict' } });
});

Then('the employee receives a record showing the election with its effective date', async ({ workforceScenario }) => {
  expect(await workforceScenario.readOwnEmployeeEnrollmentElection()).toEqual({
    ok: true,
    value: {
      enrollmentId: workforceScenario.employeeEnrollmentId, electionId: workforceScenario.employeeElectionId,
      optionCode: 'individual', effectiveOn: workforceScenario.employeeElectionEffectiveOn,
      status: 'pending_confirmation', submittedAt: expect.any(Date),
    },
  });
  expect(await workforceScenario.readOwnEmployeeEnrollmentElection(false)).toEqual({ ok: false, error: { code: 'not_found' } });
});

Then("any confirmation or final approval requirement follows the plan's stated process", async ({ workforceScenario }) => {
  const second = await workforceScenario.publishOwnEmployeeEnrollment(true, false, false);
  if (!second.ok) throw new Error('Expected an offer with no confirmation requirement');
  expect(await workforceScenario.submitOwnEmployeeEnrollmentElection('waive', second.value)).toMatchObject({
    ok: true, value: { enrollmentId: second.value, optionCode: 'waive', status: 'recorded' },
  });
  expect(await workforceScenario.readOwnEmployeeEnrollmentElection()).toMatchObject({
    ok: true, value: { status: 'pending_confirmation' },
  });
});

Given("the plan's stated election deadline has passed", async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  const closed = await workforceScenario.publishOwnEmployeeEnrollment(true, false, false, 'closed');
  const exception = await workforceScenario.publishOwnEmployeeEnrollment(true, false, true, 'exception_review');
  if (!closed.ok || !exception.ok) throw new Error('Expected enrollment offers with both late election policies');
  workforceScenario.employeeEnrollmentId = closed.value;
  workforceScenario.lateExceptionEnrollmentId = exception.value;

  const existing = await workforceScenario.submitOwnEmployeeEnrollmentElection('individual', closed.value, 14);
  if (!existing.ok) throw new Error('Expected an election on the stated deadline');
  workforceScenario.employeeElectionId = existing.value.electionId;
});

When('the employee attempts to submit or change an election', async ({ workforceScenario }) => {
  expect(await workforceScenario.submitOwnEmployeeEnrollmentElection('waive', undefined, 15)).toMatchObject({
    ok: false, error: { code: 'conflict', details: { reason: 'deadline_passed' } },
  });
  expect(await workforceScenario.submitOwnEmployeeEnrollmentElection('waive', workforceScenario.lateExceptionEnrollmentId, 15)).toMatchObject({
    ok: false, error: { code: 'conflict', details: { reason: 'deadline_passed' } },
  });
});

Then('the employee is told whether the election is unavailable or requires an authorized exception review', async ({ workforceScenario }) => {
  const electionDeadline = workforceScenario.enrollmentTerms.electionDeadline;
  expect(await workforceScenario.submitOwnEmployeeEnrollmentElection('waive', undefined, 15)).toEqual({
    ok: false, error: { code: 'conflict', details: {
      reason: 'deadline_passed', electionDeadline, availability: 'unavailable',
    } },
  });
  expect(await workforceScenario.submitOwnEmployeeEnrollmentElection('waive', workforceScenario.lateExceptionEnrollmentId, 15)).toEqual({
    ok: false, error: { code: 'conflict', details: {
      reason: 'deadline_passed', electionDeadline, availability: 'authorized_exception_review_required',
      nextAction: 'contact_plan_administrator',
    } },
  });
  expect(await workforceScenario.submitOwnEmployeeEnrollmentElection('waive', workforceScenario.lateExceptionEnrollmentId, 15, false)).toEqual({
    ok: false, error: { code: 'conflict' },
  });
  expect(await workforceScenario.readOwnEmployeeEnrollmentElection(true, 15)).toMatchObject({
    ok: true, value: { optionCode: 'individual', status: 'recorded' },
  });
});

Given('an employee experiences a life event that may permit a plan election change', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  const published = await workforceScenario.publishOwnEmployeeEnrollment(true, false, true, undefined, workforceScenario.enrollmentLifeEventRules);
  if (!published.ok) throw new Error('Expected an enrollment offer with a life event policy');
  workforceScenario.employeeEnrollmentId = published.value;
});

When('the employee reports the event with its date', async ({ workforceScenario }) => {
  expect(await workforceScenario.reportOwnEnrollmentLifeEvent('marriage', undefined, false)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.reportOwnEnrollmentLifeEvent('unlisted-event')).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.reportOwnEnrollmentLifeEvent('marriage', '2026-02-30')).toEqual({ ok: false, error: { code: 'invalid_input' } });
  const result = await workforceScenario.reportOwnEnrollmentLifeEvent('marriage');
  if (!result.ok) throw new Error('Expected a life event report');
  workforceScenario.enrollmentLifeEventReportId = result.value.reportId;
  expect(await workforceScenario.reportOwnEnrollmentLifeEvent('marriage')).toEqual({ ok: false, error: { code: 'conflict' } });
});

Then('the employee receives the reporting deadline with applicable evidence requirements', async ({ workforceScenario }) => {
  const occurredOn = workforceScenario.enrollmentLifeEventDate;
  const rule = workforceScenario.enrollmentLifeEventRules[0];
  const deadline = new Date(occurredOn);
  deadline.setUTCDate(deadline.getUTCDate() + rule.reportingWindowDays);
  expect(await workforceScenario.readOwnEnrollmentLifeEvent()).toEqual({
    ok: true,
    value: {
      reportId: workforceScenario.enrollmentLifeEventReportId, enrollmentId: workforceScenario.employeeEnrollmentId,
      eventCode: rule.eventCode, occurredOn, reportingDeadline: deadline.toISOString().slice(0, 10),
      evidenceRequirements: rule.evidenceRequirements,
      status: 'pending_eligibility_review', reviewBasis: 'plan_and_applicable_law',
    },
  });
  expect(await workforceScenario.readOwnEnrollmentLifeEvent(false)).toEqual({ ok: false, error: { code: 'not_found' } });
});

Then('the plan plus applicable law determine whether the event permits a change', async ({ workforceScenario }) => {
  expect(await workforceScenario.readOwnEnrollmentLifeEvent()).toMatchObject({
    ok: true, value: { status: 'pending_eligibility_review', reviewBasis: 'plan_and_applicable_law' },
  });
  expect(await workforceScenario.submitOwnEmployeeEnrollmentElection('individual', undefined, 15)).toMatchObject({
    ok: false, error: { details: { reason: 'deadline_passed' } },
  });
});

Given('an employee elects dependent coverage after the plan requests evidence', async ({ workforceScenario }) => {
  await workforceScenario.prepareDependentEnrollmentElection();
});

When('the employee submits the requested evidence through an authorized channel', async ({ workforceScenario }) => {
  expect(await workforceScenario.submitDependentEnrollmentEvidence('Declared spouse relationship', false)).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  const first = await workforceScenario.submitDependentEnrollmentEvidence('Declared spouse relationship');
  if (!first.ok) throw new Error('Expected a pending evidence submission');
  expect(first.value.status).toBe('pending');
  expect(await workforceScenario.getDependentEvidenceForReview(first.value.evidenceId, false)).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  expect(await workforceScenario.getDependentEvidenceForReview(first.value.evidenceId)).toEqual({
    ok: true, value: {
      evidenceId: first.value.evidenceId, electionId: workforceScenario.employeeElectionId,
      declaration: 'Declared spouse relationship', requirement: workforceScenario.dependentEvidenceRequirement,
    },
  });
  expect(await workforceScenario.reviewDependentEvidence(first.value.evidenceId, 'needs_more_information', 'Provide the relationship start date.')).toEqual({
    ok: true, value: true,
  });
  const second = await workforceScenario.submitDependentEnrollmentEvidence('Declared spouse relationship beginning 2025-04-01');
  if (!second.ok) throw new Error('Expected supplemental evidence');
  workforceScenario.dependentEvidenceIds = [first.value.evidenceId, second.value.evidenceId];
});

Then('the employee can see whether review is pending, accepted, or needs more information', async ({ workforceScenario }) => {
  const [first, second] = workforceScenario.dependentEvidenceIds ?? [];
  if (!first || !second) throw new Error('Expected both evidence submissions');
  expect(await workforceScenario.readOwnDependentEvidence(first)).toEqual({
    ok: true, value: {
      evidenceId: first, electionId: workforceScenario.employeeElectionId,
      status: 'needs_more_information', reviewReason: 'Provide the relationship start date.', coverageStatus: 'unconfirmed',
    },
  });
  expect(await workforceScenario.readOwnDependentEvidence(second)).toMatchObject({ ok: true, value: { status: 'pending' } });
  expect(await workforceScenario.reviewDependentEvidence(second, 'accepted', 'The declaration includes the required date.')).toEqual({
    ok: true, value: true,
  });
  expect(await workforceScenario.readOwnDependentEvidence(second, false)).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.readOwnDependentEvidence(second)).toEqual({
    ok: true, value: {
      evidenceId: second, electionId: workforceScenario.employeeElectionId, status: 'accepted',
      reviewReason: 'The declaration includes the required date.', coverageStatus: 'unconfirmed',
    },
  });
});

Then('the plan does not represent coverage as active before confirming its effective status', async ({ workforceScenario }) => {
  expect(await workforceScenario.readOwnEmployeeEnrollmentElection()).toMatchObject({
    ok: true, value: { optionCode: 'dependent', status: 'pending_confirmation' },
  });
});

const missingElectionInformation = 'Provide the dependent relationship start date required by section 6.';

Given('an election is incomplete or conflicts with a stated plan rule', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  workforceScenario.dependentEvidenceRequirement = 'Declare the dependent relationship and the relationship start date.';
  const published = await workforceScenario.publishOwnEmployeeEnrollment(true, false, true);
  if (!published.ok) throw new Error('Expected an enrollment that requires dependent evidence');
  workforceScenario.employeeEnrollmentId = published.value;
  const election = await workforceScenario.submitOwnEmployeeEnrollmentElection('dependent');
  if (!election.ok) throw new Error('Expected an election awaiting confirmation');
  workforceScenario.employeeElectionId = election.value.electionId;
  expect(await workforceScenario.readOwnEmployeeElectionCorrection()).toEqual({
    ok: true, value: { originalElection: election.value },
  });
});

When('the employee receives a request to correct it', async ({ workforceScenario }) => {
  const deadline = workforceScenario.enrollmentTerms.electionDeadline;
  expect(await workforceScenario.requestEmployeeElectionCorrection(missingElectionInformation, deadline, false)).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  expect(await workforceScenario.requestEmployeeElectionCorrection(missingElectionInformation, '2026-02-30')).toEqual({
    ok: false, error: { code: 'invalid_input' },
  });
  expect(await workforceScenario.requestEmployeeElectionCorrection(missingElectionInformation, deadline)).toEqual({
    ok: true, value: true,
  });
});

Then('the employee is told what information is missing, including any applicable deadline', async ({ workforceScenario }) => {
  expect(await workforceScenario.readOwnEmployeeElectionCorrection()).toMatchObject({
    ok: true, value: { correction: {
      status: 'correction_requested',
      requiredInformation: missingElectionInformation,
      responseDeadline: workforceScenario.enrollmentTerms.electionDeadline,
    } },
  });
  expect(await workforceScenario.readOwnEmployeeElectionCorrection(false)).toEqual({ ok: false, error: { code: 'not_found' } });
});

Then('the employee can distinguish the original submission from the correction status', async ({ workforceScenario }) => {
  const original = await workforceScenario.readOwnEmployeeEnrollmentElection();
  expect(original).toMatchObject({
    ok: true, value: { electionId: workforceScenario.employeeElectionId, optionCode: 'dependent', status: 'pending_confirmation' },
  });
  if (!original.ok) throw new Error('Expected the original election receipt');
  expect(await workforceScenario.requestEmployeeElectionCorrection('Replace the original notice')).toEqual({
    ok: false, error: { code: 'conflict' },
  });
  expect(await workforceScenario.readOwnEmployeeElectionCorrection()).toEqual({
    ok: true, value: {
      originalElection: original.value,
      correction: {
        status: 'correction_requested',
        requiredInformation: missingElectionInformation,
        responseDeadline: workforceScenario.enrollmentTerms.electionDeadline,
      },
    },
  });
});

Given('a U.S. employee participates in a retirement plan that permits a deferral change', async ({ workforceScenario }) => {
  await workforceScenario.prepareRetirementEnrollment();
  expect(await workforceScenario.submitOwnRetirementDeferralChange(500)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.registerRetirementDeferralTerms(false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforceScenario.registerRetirementDeferralTerms()).toEqual({ ok: true, value: true });
});

When('the employee submits a permitted contribution change', async ({ workforceScenario }) => {
  expect(await workforceScenario.submitOwnRetirementDeferralChange(601)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.submitOwnRetirementDeferralChange(500, 'roth')).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.submitOwnRetirementDeferralChange(500)).toMatchObject({ ok: true });
});

Then('the employee receives the recorded rate or amount with its effective payroll date', async ({ workforceScenario }) => {
  expect(await workforceScenario.readOwnRetirementDeferralChange()).toMatchObject({
    ok: true, value: {
      electionId: workforceScenario.employeeElectionId, status: 'recorded',
      rateBasisPoints: 500, effectivePayrollDate: workforceScenario.employeeElectionEffectiveOn,
    },
  });
  expect(await workforceScenario.readOwnRetirementDeferralChange(false)).toEqual({ ok: false, error: { code: 'not_found' } });
});

Then("Contribution types, limits, plus tax treatment follow current law under the plan's terms", async ({ workforceScenario }) => {
  expect(await workforceScenario.submitOwnRetirementDeferralChange(550)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.readOwnRetirementDeferralChange()).toEqual({
    ok: true, value: {
      electionId: workforceScenario.employeeElectionId, status: 'recorded', effectivePayrollDate: workforceScenario.employeeElectionEffectiveOn,
      rateBasisPoints: 500, maxRateBasisPoints: 600, taxTreatment: 'pre_tax', policyReference: workforceScenario.retirementDeferralPolicyReference,
    },
  });
});

Given('an employee is signed in to a benefits process', async ({ workforceScenario }) => {
  await workforceScenario.preparePrivateBenefitInformation();
});

When('the employee views benefit information', async ({ workforceScenario }) => {
  const own = await workforceScenario.readBenefitInformation();
  expect(own.enrollment).toMatchObject({ ok: true, value: { planName: workforceScenario.enrollmentTerms.planName } });
  expect(own.election).toMatchObject({ ok: true, value: { optionCode: 'dependent', enrollmentId: workforceScenario.employeeEnrollmentId } });
  expect(own.evidence).toEqual({
    ok: true,
    value: {
      evidenceId: expect.any(String), electionId: workforceScenario.employeeElectionId,
      status: 'pending', coverageStatus: 'unconfirmed',
    },
  });
});

Then('the employee can access only information authorized for that employee', async ({ workforceScenario }) => {
  const other = await workforceScenario.readBenefitInformation(true);
  expect(other.enrollment).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(other.election).toEqual({ ok: false, error: { code: 'not_found' } });
});

Then('dependent evidence is not exposed to unrelated workers', async ({ workforceScenario }) => {
  const other = await workforceScenario.readBenefitInformation(true);
  expect(other.evidence).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(other.reviewerEvidence).toEqual({ ok: false, error: { code: 'forbidden' } });
});

Given('payroll receives an authorized benefit deduction instruction with an effective date', async ({ workforceScenario }) => {
  await prepareAuthorizedBenefitDeduction(workforceScenario);
});

async function prepareAuthorizedBenefitDeduction(workforceScenario: WorkforceScenario) {
  await workforceScenario.prepareOwnEmployeeProfile();
  const offer = await workforceScenario.publishOwnEmployeeEnrollment(true, false, false);
  if (!offer.ok) throw new Error('Expected a benefit offer');
  workforceScenario.employeeEnrollmentId = offer.value;
  const election = await workforceScenario.submitOwnEmployeeEnrollmentElection('individual');
  if (!election.ok) throw new Error('Expected a recorded benefit election');
  workforceScenario.employeeElectionId = election.value.electionId;
  expect(await workforceScenario.authorizeBenefitDeduction(false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  const instruction = await workforceScenario.authorizeBenefitDeduction();
  if (!instruction.ok) throw new Error('Expected an authorized benefit deduction');
  workforceScenario.benefitDeductionInstructionId = instruction.value;
}

When('payroll applies the approved instruction to the applicable pay period', async ({ workforceScenario }) => {
  expect(await workforceScenario.applyBenefitDeduction(0, false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforceScenario.applyBenefitDeduction(-1)).toMatchObject({ ok: true, value: { outcome: 'held' } });
  const applied = await workforceScenario.applyBenefitDeduction();
  expect(applied).toMatchObject({ ok: true, value: { outcome: 'applied' } });
  expect(await workforceScenario.applyBenefitDeduction()).toEqual(applied);
  expect(await workforceScenario.applyBenefitDeduction(1)).toEqual({ ok: false, error: { code: 'conflict' } });
});

Then('the payroll record shows the deduction amount for the pay period, or identifies a hold or exception if it cannot be applied', async ({ workforceScenario }) => {
  expect(await workforceScenario.readBenefitDeductionResult()).toMatchObject({
    ok: true, value: { ...workforceScenario.benefitDeductionPeriod(), outcome: 'applied', appliedAmountMinor: 1250, currency: 'USD' },
  });
  expect(await workforceScenario.readBenefitDeductionResult(-1)).toMatchObject({
    ok: true, value: { ...workforceScenario.benefitDeductionPeriod(-1), outcome: 'held', holdReason: 'instruction_not_effective' },
  });
});

Then('payroll can reconcile the election, instruction, result, plus any exception', async ({ workforceScenario }) => {
  const instruction = {
    electionId: workforceScenario.employeeElectionId, instructionId: workforceScenario.benefitDeductionInstructionId,
    amountMinor: 1250, currency: 'USD', effectiveOn: workforceScenario.employeeElectionEffectiveOn,
  };
  expect(await workforceScenario.readBenefitDeductionResult()).toEqual({
    ok: true, value: { ...instruction, ...workforceScenario.benefitDeductionPeriod(), outcome: 'applied', appliedAmountMinor: 1250 },
  });
  expect(await workforceScenario.readBenefitDeductionResult(-1)).toEqual({
    ok: true, value: { ...instruction, ...workforceScenario.benefitDeductionPeriod(-1), outcome: 'held', holdReason: 'instruction_not_effective' },
  });
  expect(await workforceScenario.readBenefitDeductionResult(0, false)).toEqual({ ok: false, error: { code: 'forbidden' } });
});

Given('a U.S. retirement plan receives employee salary deferrals through payroll', async ({ workforceScenario }) => {
  await workforceScenario.prepareRetirementEnrollment();
  expect(await workforceScenario.registerRetirementDeferralTerms()).toEqual({ ok: true, value: true });
  expect(await workforceScenario.submitOwnRetirementDeferralChange(500)).toMatchObject({ ok: true, value: { status: 'recorded' } });
});

When('payroll withholds an authorized deferral from compensation', async ({ workforceScenario }) => {
  expect(await workforceScenario.recordRetirementWithholding(false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  const withholding = await workforceScenario.recordRetirementWithholding();
  if (!withholding.ok) throw new Error('Expected a withholding against the authorized deferral');
  workforceScenario.retirementWithholdingId = withholding.value;
  expect(await workforceScenario.recordRetirementWithholding()).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.readRetirementContribution()).toMatchObject({
    ok: true, value: { status: 'pending_deposit', amountMinor: 12_500 },
  });
});

Then('the employer deposits the participant contribution as soon as it can reasonably be segregated under applicable rules', async ({ workforceScenario }) => {
  expect(await workforceScenario.recordRetirementDeposit(12_500, workforceScenario.retirementWithheldAt)).toEqual({
    ok: false, error: { code: 'conflict' },
  });
  expect(await workforceScenario.recordRetirementDeposit(12_499)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.recordRetirementDeposit()).toEqual({ ok: true, value: true });
  expect(await workforceScenario.recordRetirementDeposit()).toEqual({ ok: false, error: { code: 'conflict' } });
});

Then('the contribution record can be matched to the participant, including the payroll period', async ({ workforceScenario }) => {
  expect(await workforceScenario.readRetirementContribution(false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforceScenario.readRetirementContribution()).toEqual({
    ok: true,
    value: {
      withholdingId: workforceScenario.retirementWithholdingId, electionId: workforceScenario.employeeElectionId,
      employeeProfileId: workforceScenario.employeeProfileId, effectivePayrollDate: workforceScenario.employeeElectionEffectiveOn,
      ...workforceScenario.retirementPayrollPeriod, payrollReference: 'PAY-DEFERRAL-001', amountMinor: 12_500, currency: 'USD',
      withheldAt: workforceScenario.retirementWithheldAt, segregationReadyAt: workforceScenario.retirementSegregationReadyAt,
      depositReference: 'DEPOSIT-001', depositedAt: workforceScenario.retirementSegregationReadyAt, status: 'deposited',
    },
  });
});

Given('a payroll deduction does not match the plan contribution record', async ({ workforceScenario }) => {
  await workforceScenario.prepareRetirementEnrollment();
  expect(await workforceScenario.registerRetirementDeferralTerms()).toEqual({ ok: true, value: true });
  expect(await workforceScenario.submitOwnRetirementDeferralChange(500)).toMatchObject({ ok: true });
  const withholding = await workforceScenario.recordRetirementWithholding();
  if (!withholding.ok) throw new Error('Expected a withholding to reconcile against the plan statement');
  workforceScenario.retirementWithholdingId = withholding.value;
});

When('payroll identifies the discrepancy during reconciliation', async ({ workforceScenario }) => {
  expect(await workforceScenario.openRetirementContributionDiscrepancy(12_500)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.openRetirementContributionDiscrepancy(11_500)).toEqual({ ok: true, value: true });
});

Then('the discrepancy is assigned for investigation, followed by correction', async ({ workforceScenario }) => {
  expect(await workforceScenario.readRetirementContributionDiscrepancy()).toEqual({
    ok: true, value: {
      withholdingId: workforceScenario.retirementWithholdingId,
      observedAmountMinor: 11_500, expectedAmountMinor: 12_500, observationReference: 'PLAN-STATEMENT-001',
      investigatorPrincipalId: workforceScenario.retirementInvestigatorId, status: 'investigation_pending',
    },
  });
  expect(await workforceScenario.confirmRetirementContributionCorrection()).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.recordRetirementDeposit()).toEqual({ ok: true, value: true });
  expect(await workforceScenario.confirmRetirementContributionCorrection(false)).toEqual({ ok: false, error: { code: 'conflict' } });
});

Then('the employee is not told that a correction or tax treatment is complete until confirmed', async ({ workforceScenario }) => {
  const withholdingId = workforceScenario.retirementWithholdingId;
  expect(await workforceScenario.readOwnRetirementCorrection()).toEqual({
    ok: true, value: { withholdingId, status: 'investigation_pending' },
  });
  expect(await workforceScenario.readOwnRetirementCorrection(false)).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.confirmRetirementContributionCorrection()).toEqual({ ok: true, value: true });
  expect(await workforceScenario.confirmRetirementContributionCorrection()).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.readRetirementContributionDiscrepancy()).toMatchObject({
    ok: true, value: { status: 'correction_confirmed', confirmedDepositReference: 'DEPOSIT-001' },
  });
  expect(await workforceScenario.readOwnRetirementCorrection()).toEqual({
    ok: true, value: { withholdingId, status: 'correction_confirmed' },
  });
});

Given('a deduction instruction is missing authorization or conflicts with its effective date', async ({ workforceScenario }) => {
  await prepareAuthorizedBenefitDeduction(workforceScenario);
  expect(await workforceScenario.readOwnBenefitDeductionHolds()).toEqual({ ok: true, value: [] });
});

When('payroll reviews the instruction for processing', async ({ workforceScenario }) => {
  expect(await workforceScenario.applyBenefitDeduction(-1)).toMatchObject({
    ok: true, value: { outcome: 'held', holdReason: 'instruction_not_effective' },
  });
});

Then('payroll holds the instruction, then asks the authorized owner to resolve the conflict', async ({ workforceScenario }) => {
  expect(await workforceScenario.readOwnBenefitDeductionHolds()).toEqual({
    ok: true, value: [{
      instructionId: workforceScenario.benefitDeductionInstructionId, electionId: workforceScenario.employeeElectionId,
      effectiveOn: workforceScenario.employeeElectionEffectiveOn, ownerPrincipalId: workforceScenario.benefitDeductionOwnerId,
      ...workforceScenario.benefitDeductionPeriod(-1),
      reason: 'instruction_not_effective', nextAction: 'review_effective_date',
    }],
  });
  expect(await workforceScenario.readOwnBenefitDeductionHolds('other')).toEqual({ ok: true, value: [] });
  expect(await workforceScenario.readOwnBenefitDeductionHolds('without_permission')).toEqual({ ok: false, error: { code: 'forbidden' } });
});

Then('payroll does not substitute an assumed deduction or contribution amount', async ({ workforceScenario }) => {
  const result = await workforceScenario.readBenefitDeductionResult(-1);
  expect(result).toEqual({
    ok: true, value: {
      instructionId: workforceScenario.benefitDeductionInstructionId, electionId: workforceScenario.employeeElectionId,
      amountMinor: 1250, currency: 'USD', effectiveOn: workforceScenario.employeeElectionEffectiveOn,
      ...workforceScenario.benefitDeductionPeriod(-1), outcome: 'held', holdReason: 'instruction_not_effective',
    },
  });
  expect(await workforceScenario.applyBenefitDeduction(-1)).toEqual(result);
  expect(await workforceScenario.readBenefitDeductionResult()).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.applyBenefitDeduction()).toMatchObject({ ok: true, value: { outcome: 'applied', appliedAmountMinor: 1250 } });
  expect(await workforceScenario.readOwnBenefitDeductionHolds()).toEqual({ ok: true, value: [] });
  expect(await workforceScenario.readBenefitDeductionResult(-1)).toEqual(result);
});

Given('a worker record changes in a way that may affect plan eligibility', async ({ workforceScenario }) => {
  await workforceScenario.prepareBenefitEligibilityReview();
  expect(await workforceScenario.readBenefitEligibilityReview()).toEqual({ ok: false, error: { code: 'not_found' } });
});

When('an authorized administrator reviews the event against the governing plan', async ({ workforceScenario }) => {
  expect(await workforceScenario.recordBenefitEligibilityReview(false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforceScenario.recordBenefitEligibilityReview(true, randomUUID())).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.recordBenefitEligibilityReview()).toEqual({ ok: true, value: true });
});

Then('authorized users can see the eligibility result plus its effective date', async ({ workforceScenario }) => {
  expect(await workforceScenario.readBenefitEligibilityReview(false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforceScenario.readBenefitEligibilityReview()).toEqual({
    ok: true,
    value: {
      enrollmentId: workforceScenario.employeeEnrollmentId, statusChangeId: workforceScenario.benefitEligibilityStatusChangeId,
      outcome: 'ineligible', effectiveOn: workforceScenario.enrollmentTerms.opensOn,
      rationale: workforceScenario.benefitEligibilityRationale, reviewedAt: expect.any(Date),
      planDocumentReference: workforceScenario.enrollmentTerms.planDocumentReference,
      coverageStatus: 'unconfirmed',
    },
  });
});

Then('the event does not establish coverage or override plan terms', async ({ workforceScenario }) => {
  expect(await workforceScenario.readOwnEmployeeEnrollment()).toEqual({
    ok: true, value: { enrollmentId: workforceScenario.employeeEnrollmentId, ...workforceScenario.enrollmentTerms },
  });
  expect(await workforceScenario.recordBenefitEligibilityReview()).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.readBenefitEligibilityReview()).toMatchObject({
    ok: true, value: { outcome: 'ineligible', coverageStatus: 'unconfirmed' },
  });
});

Given('an employee has an enrollment event with a defined deadline', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  workforceScenario.dependentEvidenceRequirement = 'Declare the dependent relationship under section 6.';
  const published = await workforceScenario.publishOwnEmployeeEnrollment();
  if (!published.ok) throw new Error('Expected a published enrollment offer');
  workforceScenario.employeeEnrollmentId = published.value;
  expect(await workforceScenario.readOwnEnrollmentDeadlineNotice()).toEqual({ ok: false, error: { code: 'not_found' } });
});

When('an authorized administrator issues enrollment information', async ({ workforceScenario }) => {
  expect(await workforceScenario.issueOwnEnrollmentDeadlineNotice(false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforceScenario.issueOwnEnrollmentDeadlineNotice()).toEqual({ ok: true, value: true });
  expect(await workforceScenario.issueOwnEnrollmentDeadlineNotice()).toEqual({ ok: false, error: { code: 'conflict' } });
});

Then('the notice states the choices, deadline, required evidence, plus contact path', async ({ workforceScenario }) => {
  expect(await workforceScenario.readOwnEnrollmentDeadlineNotice()).toMatchObject({
    ok: true,
    value: {
      planRules: { electionDeadline: workforceScenario.enrollmentTerms.electionDeadline, options: workforceScenario.enrollmentTerms.options },
      employerWorkflow: { contactPath: workforceScenario.enrollmentNoticeWorkflow.contactPath },
    },
  });
  expect(await workforceScenario.readOwnEnrollmentDeadlineNotice(false)).toEqual({ ok: false, error: { code: 'not_found' } });
});

Then('it distinguishes plan rules from employer workflow instructions', async ({ workforceScenario }) => {
  expect(await workforceScenario.readOwnEnrollmentDeadlineNotice()).toEqual({
    ok: true,
    value: {
      enrollmentId: workforceScenario.employeeEnrollmentId,
      planRules: workforceScenario.enrollmentTerms,
      employerWorkflow: workforceScenario.enrollmentNoticeWorkflow,
      issuedAt: expect.any(Date),
    },
  });
});

const declarationForReviewer = 'Declared dependent relationship; supporting start date is still being confirmed.';
const evidenceFollowup = 'Provide the relationship start date to complete the declaration.';

Given('a dependent coverage election requires plan eligibility evidence', async ({ workforceScenario }) => {
  await workforceScenario.prepareDependentEnrollmentElection();
  const evidence = await workforceScenario.submitDependentEnrollmentEvidence(declarationForReviewer);
  if (!evidence.ok) throw new Error('Expected evidence to assess');
  workforceScenario.dependentEvidenceUnderReviewId = evidence.value.evidenceId;
});

When('an authorized reviewer assesses the submitted evidence', async ({ workforceScenario }) => {
  const evidenceId = workforceScenario.dependentEvidenceUnderReviewId;
  if (!evidenceId) throw new Error('Expected evidence to assess');
  expect(await workforceScenario.getDependentEvidenceForReview(evidenceId)).toEqual({
    ok: true, value: {
      evidenceId, electionId: workforceScenario.employeeElectionId,
      declaration: declarationForReviewer, requirement: workforceScenario.dependentEvidenceRequirement,
    },
  });
});

Then('the reviewer records a decision or a specific request for more information', async ({ workforceScenario }) => {
  const evidenceId = workforceScenario.dependentEvidenceUnderReviewId;
  if (!evidenceId) throw new Error('Expected evidence to assess');
  expect(await workforceScenario.reviewDependentEvidence(evidenceId, 'needs_more_information', evidenceFollowup, false)).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  expect(await workforceScenario.reviewDependentEvidence(evidenceId, 'needs_more_information', ' ')).toEqual({
    ok: false, error: { code: 'invalid_input' },
  });
  expect(await workforceScenario.reviewDependentEvidence(evidenceId, 'needs_more_information', evidenceFollowup)).toEqual({ ok: true, value: true });
  expect(await workforceScenario.reviewDependentEvidence(evidenceId, 'accepted', 'Repeated review')).toEqual({
    ok: false, error: { code: 'conflict' },
  });
  expect(await workforceScenario.readOwnDependentEvidence(evidenceId)).toEqual({
    ok: true, value: {
      evidenceId, electionId: workforceScenario.employeeElectionId, status: 'needs_more_information',
      reviewReason: evidenceFollowup, coverageStatus: 'unconfirmed',
    },
  });
});

Then('only authorized reviewers can access the evidence', async ({ workforceScenario }) => {
  const evidenceId = workforceScenario.dependentEvidenceUnderReviewId;
  if (!evidenceId) throw new Error('Expected evidence to assess');
  expect(await workforceScenario.getDependentEvidenceForReview(evidenceId, false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforceScenario.getDependentEvidenceForReview(evidenceId, true, false)).toEqual({ ok: false, error: { code: 'not_found' } });
});

const electionDisputeExplanation = 'My signed enrollment form selected the waiver option.';
const electionDisputeDecisionReason = 'The signed form supports the waiver option in the published plan.';

Given('an employee disputes a recorded election or effective date', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  const offer = await workforceScenario.publishOwnEmployeeEnrollment(true, false, false);
  if (!offer.ok) throw new Error('Expected a benefit enrollment offer');
  workforceScenario.employeeEnrollmentId = offer.value;
  const election = await workforceScenario.submitOwnEmployeeEnrollmentElection('individual');
  if (!election.ok) throw new Error('Expected a recorded benefit election');
  workforceScenario.employeeElectionId = election.value.electionId;
  expect(await workforceScenario.submitBenefitElectionDispute(electionDisputeExplanation, false)).toEqual({
    ok: false, error: { code: 'conflict' },
  });
  expect(await workforceScenario.submitBenefitElectionDispute(electionDisputeExplanation)).toEqual({ ok: true, value: true });
});

When('an authorized administrator reviews the submission against the plan terms', async ({ workforceScenario }) => {
  expect(await workforceScenario.readBenefitElectionDispute('unrelated')).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.readBenefitElectionDispute()).toEqual({
    ok: true, value: {
      electionId: workforceScenario.employeeElectionId, explanation: electionDisputeExplanation,
      planDocumentReference: workforceScenario.enrollmentTerms.planDocumentReference,
      original: { optionCode: 'individual', effectiveOn: workforceScenario.employeeElectionEffectiveOn, submittedAt: expect.any(Date) },
    },
  });
});

Then('the administrator records the correction, or explains the decision with its next review path', async ({ workforceScenario }) => {
  const correction = { outcome: 'corrected', correctedOptionCode: 'waive' } as const;
  expect(await workforceScenario.decideBenefitElectionDispute(correction, electionDisputeDecisionReason, false)).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  expect(await workforceScenario.decideBenefitElectionDispute({
    outcome: 'corrected', correctedOptionCode: 'unlisted',
  }, electionDisputeDecisionReason)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.decideBenefitElectionDispute(correction, electionDisputeDecisionReason)).toEqual({ ok: true, value: true });
});

Then('authorized reviewers can access the prior record, including correction history', async ({ workforceScenario }) => {
  expect(await workforceScenario.decideBenefitElectionDispute({
    outcome: 'upheld', nextReviewPath: 'Contact the plan administrator',
  }, 'Attempt to replace the correction')).toEqual({ ok: false, error: { code: 'conflict' } });
  const record = await workforceScenario.readBenefitElectionDispute();
  expect(record).toEqual({
    ok: true,
    value: {
      electionId: workforceScenario.employeeElectionId, explanation: electionDisputeExplanation,
      planDocumentReference: workforceScenario.enrollmentTerms.planDocumentReference,
      original: { optionCode: 'individual', effectiveOn: workforceScenario.employeeElectionEffectiveOn, submittedAt: expect.any(Date) },
      decision: { outcome: 'corrected', correctedOptionCode: 'waive', reason: electionDisputeDecisionReason, decidedAt: expect.any(Date) },
    },
  });
  expect(await workforceScenario.readBenefitElectionDispute('employee')).toEqual(record);
  expect(await workforceScenario.readOwnEmployeeEnrollmentElection()).toMatchObject({
    ok: true, value: { optionCode: 'individual', effectiveOn: workforceScenario.employeeElectionEffectiveOn },
  });
});

Given('an approved benefit election changes a payroll deduction or contribution instruction', async ({ workforceScenario }) => {
  await prepareAuthorizedBenefitDeduction(workforceScenario);
});

When('an authorized administrator reconciles the instruction with the applicable payroll period', async ({ workforceScenario }) => {
  expect(await workforceScenario.reconcileBenefitDeduction(null, { authorized: false })).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  expect(await workforceScenario.reconcileBenefitDeduction(null)).toMatchObject({
    ok: true, value: {
      instructionId: workforceScenario.benefitDeductionInstructionId,
      ...workforceScenario.benefitDeductionPeriod(),
      instruction: { electionId: workforceScenario.employeeElectionId, amountMinor: 1250, currency: 'USD' },
    },
  });
});

Then('mismatched, missing, or late items are identified for correction before or after processing, as applicable', async ({ workforceScenario }) => {
  expect(await workforceScenario.reconcileBenefitDeduction({ amountMinor: 1200, currency: 'USD' })).toMatchObject({
    ok: true, value: { issues: ['amount_or_currency_mismatch'], correctionStage: 'before_processing' },
  });
  expect(await workforceScenario.reconcileBenefitDeduction(null, { dayOffset: 1, processed: true })).toMatchObject({
    ok: true, value: { issues: ['missing'], correctionStage: 'after_processing' },
  });
  expect(await workforceScenario.reconcileBenefitDeduction({
    amountMinor: 1250, currency: 'USD', postedOn: workforceScenario.benefitDeductionPeriod(1).periodEnd,
  }, { dayOffset: 1 })).toMatchObject({
    ok: true, value: { issues: ['late'], correctionStage: 'after_processing' },
  });
});

Then('outsourcing alone does not shift applicable deposit duties or employer tax responsibilities', async ({ workforceScenario }) => {
  const observed = { amountMinor: 1250, currency: 'USD', postedOn: workforceScenario.benefitDeductionPeriod().periodEnd };
  expect(await workforceScenario.reconcileBenefitDeduction(observed)).toMatchObject({
    ok: true, value: { processor: 'provider', responsibleParty: 'employer', issues: [] },
  });
  expect(await workforceScenario.reconcileBenefitDeduction(observed, { processor: 'employer' })).toMatchObject({
    ok: true, value: { processor: 'employer', responsibleParty: 'employer', issues: [] },
  });
});

Given('an administrator lacks authority to amend the governing plan', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  const published = await workforceScenario.publishOwnEmployeeEnrollment();
  if (!published.ok) throw new Error('Expected a published offer from the administrator');
  workforceScenario.employeeEnrollmentId = published.value;
});

When('the administrator attempts to change eligibility or coverage terms', async ({ workforceScenario }) => {
  workforceScenario.planAmendmentAttempt = await workforceScenario.publishAmendedEnrollmentTerms(false);
});

Then('the change is blocked or referred to the authorized plan decision-maker', async ({ workforceScenario }) => {
  expect(workforceScenario.planAmendmentAttempt).toEqual({ ok: false, error: { code: 'forbidden' } });
});

Then('the recorded plan terms remain unchanged', async ({ workforceScenario }) => {
  expect(await workforceScenario.readOwnEmployeeEnrollment()).toEqual({
    ok: true,
    value: { enrollmentId: workforceScenario.employeeEnrollmentId, ...workforceScenario.enrollmentTerms },
  });
  expect(await workforceScenario.publishAmendedEnrollmentTerms(true, randomUUID())).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  const amendment = await workforceScenario.publishAmendedEnrollmentTerms(true);
  if (!amendment.ok) throw new Error('Expected an amended offer from an authorized plan administrator');
  expect(amendment.value).not.toBe(workforceScenario.employeeEnrollmentId);
  expect(await workforceScenario.readOwnEmployeeEnrollment('employee', amendment.value)).toMatchObject({
    ok: true, value: { planDocumentReference: 'Dental plan terms, revision 2026-B' },
  });
  expect(await workforceScenario.readOwnEmployeeEnrollment()).toEqual({
    ok: true,
    value: { enrollmentId: workforceScenario.employeeEnrollmentId, ...workforceScenario.enrollmentTerms },
  });
});

Given("a U.S. employee's work relationship ends, potentially affecting employer health coverage", async ({ workforceScenario }) => {
  await workforceScenario.prepareBenefitEligibilityReview();
});

When('an authorized administrator reviews the event under applicable plan rules for continuation coverage', async ({ workforceScenario }) => {
  const { confirmedCobraFacts: facts, confirmedCobraSchedule: confirmedSchedule } = workforceScenario;
  expect(await workforceScenario.reviewHealthContinuation({}, 'unauthorized')).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforceScenario.reviewHealthContinuation({}, 'other_organization')).toEqual({ ok: false, error: { code: 'not_found' } });
  workforceScenario.healthContinuationReview = await workforceScenario.reviewHealthContinuation({ facts, confirmedSchedule });
});

Then('the responsible party is assigned required notices, followed by next steps', async ({ workforceScenario }) => {
  const { employerNoticeDueOn, electionNoticeDueOn } = workforceScenario.confirmedCobraSchedule;
  expect(workforceScenario.healthContinuationReview).toMatchObject({
    ok: true, value: {
      status: 'eligible', nextStep: 'await_election', notices: [
        { type: 'qualifying_event', responsibleParty: 'employer', dueOn: employerNoticeDueOn },
        { type: 'election', responsibleParty: 'plan_administrator', dueOn: electionNoticeDueOn },
      ],
    },
  });
});

Then('applicable law plus the facts determine COBRA eligibility, deadlines, plus coverage', async ({ workforceScenario }) => {
  const { confirmedCobraFacts: facts, confirmedCobraSchedule, enrollmentTerms } = workforceScenario;
  const { electionDueOn, coverageLossOn, potentialCoverageThrough } = confirmedCobraSchedule;
  const event = {
    employmentEndedOn: enrollmentTerms.opensOn,
    planDocumentReference: enrollmentTerms.planDocumentReference,
  };
  expect(workforceScenario.healthContinuationReview).toMatchObject({
    ok: true, value: { ...event, status: 'eligible', electionDueOn, coverageLossOn, potentialCoverageThrough },
  });
  expect(await workforceScenario.reviewHealthContinuation({})).toEqual({
    ok: true, value: { ...event, status: 'pending_facts' },
  });
  expect(await workforceScenario.reviewHealthContinuation({ facts })).toEqual({
    ok: true, value: { ...event, status: 'pending_schedule' },
  });
  expect(await workforceScenario.reviewHealthContinuation({ facts: { ...facts, losesCoverageBecauseOfEvent: false } })).toEqual({
    ok: true, value: { ...event, status: 'ineligible' },
  });
  expect(await workforceScenario.reviewHealthContinuation({
    facts, confirmedSchedule: { ...confirmedCobraSchedule, electionDueOn: '2000-01-01' },
  })).toEqual({ ok: false, error: { code: 'invalid_input' } });
});

Given('an administrator has a defined role in benefit administration', async ({ workforceScenario }) => {
  await workforceScenario.prepareDependentEnrollmentElection();
  const evidence = await workforceScenario.submitDependentEnrollmentEvidence(declarationForReviewer);
  if (!evidence.ok) throw new Error('Expected submitted dependent evidence');
  workforceScenario.dependentEvidenceUnderReviewId = evidence.value.evidenceId;
});

When('the administrator accesses a benefit record', async ({ workforceScenario }) => {
  const evidenceId = workforceScenario.dependentEvidenceUnderReviewId;
  if (!evidenceId) throw new Error('Expected submitted dependent evidence');
  expect(await workforceScenario.getDependentEvidenceProgress(evidenceId)).toEqual({
    ok: true, value: { evidenceId, status: 'pending' },
  });
});

Then('access is limited to information needed for that authorized role', async ({ workforceScenario }) => {
  const evidenceId = workforceScenario.dependentEvidenceUnderReviewId;
  if (!evidenceId) throw new Error('Expected submitted dependent evidence');
  expect(await workforceScenario.getDependentEvidenceForReview(evidenceId, 'progress')).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  expect(await workforceScenario.getDependentEvidenceProgress(evidenceId, 'review')).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  expect(await workforceScenario.getDependentEvidenceProgress(evidenceId, 'other_organization')).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  expect(await workforceScenario.getDependentEvidenceForReview(evidenceId)).toMatchObject({
    ok: true, value: { declaration: declarationForReviewer },
  });
  expect(await workforceScenario.reviewDependentEvidence(evidenceId, 'needs_more_information', evidenceFollowup)).toEqual({
    ok: true, value: true,
  });
  expect(await workforceScenario.getDependentEvidenceProgress(evidenceId)).toEqual({
    ok: true, value: { evidenceId, status: 'needs_more_information' },
  });
});

Then('the employer does not treat every benefit record as automatically subject to HIPAA', async ({ workforceScenario }) => {
  expect(await workforceScenario.readOwnEmployeeEnrollment()).toEqual({
    ok: true,
    value: {
      enrollmentId: workforceScenario.employeeEnrollmentId,
      ...workforceScenario.enrollmentTerms,
      electionTerms: { effectiveOn: workforceScenario.employeeElectionEffectiveOn, confirmationRequired: false },
    },
  });
});

Given('benefits are offered to the employee under the applicable plan', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  const offer = await workforceScenario.publishOwnEmployeeEnrollment();
  if (!offer.ok) throw new Error('Expected an enrollment offer for the employee');
  workforceScenario.employeeEnrollmentId = offer.value;
  expect(await workforceScenario.readOwnEnrollmentDeadlineNotice()).toEqual({ ok: false, error: { code: 'not_found' } });
});

When('the employee receives enrollment instructions', async ({ workforceScenario }) => {
  expect(await workforceScenario.issueOwnEnrollmentDeadlineNotice()).toEqual({ ok: true, value: true });
});

Then('the employee can identify the plan, enrollment deadline or contact for questions', async ({ workforceScenario }) => {
  expect(await workforceScenario.readOwnEnrollmentDeadlineNotice()).toMatchObject({
    ok: true,
    value: {
      enrollmentId: workforceScenario.employeeEnrollmentId,
      planRules: {
        planName: workforceScenario.enrollmentTerms.planName,
        electionDeadline: workforceScenario.enrollmentTerms.electionDeadline,
      },
      employerWorkflow: workforceScenario.enrollmentNoticeWorkflow,
    },
  });
  expect(await workforceScenario.readOwnEnrollmentDeadlineNotice(false)).toEqual({ ok: false, error: { code: 'not_found' } });
});
