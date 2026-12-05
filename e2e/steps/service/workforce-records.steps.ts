import { randomUUID } from 'node:crypto';
import { expect } from "@playwright/test";
import { Given, When, Then } from "../../support/fixtures";

Given("an authorized administrator has confirmed the organization's details, including its position", async ({ workforceScenario }) => {
  await workforceScenario.confirmOrganizationDetails();
});

When("the administrator records the organization unit together with the position", async ({ workforceScenario }) => {
  await workforceScenario.recordOrganizationUnitWithPosition();
});

Then("the organization unit is available for workforce assignment.", async ({ workforceScenario }) => {
  expect(workforceScenario.result, `The organization structure command failed: ${JSON.stringify(workforceScenario.result)}`).toMatchObject({ ok: true });
  expect(await workforceScenario.organizationStructure()).toMatchObject({
    ok: true,
    value: { organizationUnits: [{ name: workforceScenario.organizationUnitName }] },
  });
});

Then("the position is available for workforce assignment.", async ({ workforceScenario }) => {
  expect(workforceScenario.result).toMatchObject({ ok: true });
  expect(await workforceScenario.organizationStructure()).toMatchObject({
    ok: true,
    value: { positions: [{ name: workforceScenario.positionName }] },
  });
});

Then("the administrator names an owner for each record's future updates.", async ({ workforceScenario }) => {
  expect(await workforceScenario.organizationStructure()).toMatchObject({
    ok: true,
    value: {
      organizationUnits: [{ updateOwnerName: workforceScenario.organizationUnitOwner }],
      positions: [{ updateOwnerName: workforceScenario.positionOwner }],
    },
  });
});
Given("an employee engagement has approved identity details plus work details", async ({ workforceScenario }) => {
  await workforceScenario.confirmEmployeeEngagementDetails();
});

When("an authorized administrator creates the workforce profile", async ({ workforceScenario }) => {
  await workforceScenario.createEmployeeProfile();
});

Then("the profile records the person's role, organization, manager, plus known work location; engagement category remains distinct from occupation or job title.", async ({ workforceScenario }) => {
  expect(workforceScenario.organizationId).toBeDefined();
  expect(workforceScenario.result).toMatchObject({
    ok: true,
    value: {
      ...workforceScenario.employeeProfileDetails,
      organizationId: workforceScenario.organizationId,
    },
  });
});

Given("an authorized administrator has created an employee profile", async ({ workforceScenario }) => {
  await workforceScenario.prepareEmployeeAccountLink();
});

Given("the target Wyatt account is not linked to a profile in this organization", async ({ workforceScenario }) => {
  workforceScenario.confirmEmployeeAccountIsUnlinked();
});

When("the administrator explicitly links that account to the employee profile", async ({ workforceScenario }) => {
  await workforceScenario.linkEmployeeAccountToProfile();
});

Then("the administrator can confirm the account is linked to the employee profile", async ({ workforceScenario }) => {
  expect(workforceScenario.employeeAccountLinkResult).toMatchObject({
    ok: true,
    value: {
      employeeProfileId: workforceScenario.employeeProfileId,
      employeePrincipalId: workforceScenario.employeeAccountPrincipalId,
    },
  });
});

Then("the link records which administrator created it and when", async ({ workforceScenario }) => {
  expect(workforceScenario.employeeAccountLinkResult).toMatchObject({
    ok: true,
    value: {
      linkedByPrincipalId: workforceScenario.accountLinkAdministratorPrincipalId,
      linkedAt: workforceScenario.accountLinkCreatedAt,
    },
  });
});
Given("an administrator has explicitly linked the employee's Wyatt account to an active workforce profile", async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
});

When("the employee reviews their own profile", async ({ workforceScenario }) => {
  await workforceScenario.reviewOwnEmployeeProfile();
});

Then("the employee can review their role, known work location, engagement category, occupation, and job title to identify details that need correction", async ({ workforceScenario }) => {
  expect(workforceScenario.employeeOwnProfileResult).toMatchObject({
    ok: true,
    value: {
      role: workforceScenario.employeeProfileDetails.role,
      workLocation: workforceScenario.employeeProfileDetails.workLocation,
      engagementCategory: workforceScenario.employeeProfileDetails.engagementCategory,
      occupation: workforceScenario.employeeProfileDetails.occupation,
      jobTitle: workforceScenario.employeeProfileDetails.jobTitle,
    },
  });
});

Then("internal profile and manager identifiers are not disclosed", async ({ workforceScenario }) => {
  const result = workforceScenario.employeeOwnProfileResult;
  expect(result).toMatchObject({ ok: true });
  if (!result?.ok) throw new Error("Expected the employee's own profile to be readable");
  expect(Object.keys(result.value as object).sort()).toEqual([
    "engagementCategory",
    "jobTitle",
    "occupation",
    "role",
    "workLocation",
  ]);
});

Given("an employee believes a personal detail in the workforce profile is inaccurate", async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnProfileCorrectionRequest();
});

When("the employee submits a correction request with the accurate detail", async ({ workforceScenario }) => {
  await workforceScenario.submitOwnProfileCorrectionRequest();
});

Then("the request is available for review by an authorized record owner; the employee can see that it is awaiting a decision.", async ({ workforceScenario }) => {
  expect(workforceScenario.ownProfileCorrectionRequestResult).toMatchObject({
    ok: true,
    value: {
      field: "occupation",
      proposedValue: "Human Resources Consultant",
      status: "pending",
    },
  });
  expect(await workforceScenario.pendingOwnProfileCorrectionRequestsForRecordOwner()).toMatchObject({
    ok: true,
    value: [{
      field: "occupation",
      proposedValue: "Human Resources Consultant",
      status: "pending",
    }],
  });
});
Given("an employee has submitted an occupation correction request", async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnProfileCorrectionRequest();
  await workforceScenario.submitOwnProfileCorrectionRequest();
});

When("an authorized record owner approves the request because the supporting record confirms the value", async ({ workforceScenario }) => {
  await workforceScenario.approveOwnProfileCorrectionRequest("The supporting record confirms the value.");
});

Then("the employee can see that their occupation correction was accepted as {string} with decision reason {string}", async ({ workforceScenario }, acceptedValue: string, reason: string) => {
  expect(workforceScenario.employeeCorrectionOutcomeResult).toMatchObject({
    ok: true,
    value: { field: "occupation", proposedValue: acceptedValue, status: "corrected", reasons: [reason] },
  });
});

Then("the authorized record owner can see the accepted decision and its reason.", async ({ workforceScenario }) => {
  expect(workforceScenario.employeeCorrectionDecisionResult).toMatchObject({
    ok: true,
    value: { outcome: "corrected", reasons: ["The supporting record confirms the value."] },
  });
});
When("an authorized record owner declines the request because the supporting record does not confirm the value", async ({ workforceScenario }) => {
  await workforceScenario.declineOwnProfileCorrectionRequest("The supporting record does not confirm the value.");
});

Then("the employee can see that their occupation correction was declined", async ({ workforceScenario }) => {
  expect(workforceScenario.employeeCorrectionOutcomeResult).toMatchObject({
    ok: true,
    value: { field: "occupation", status: "declined" },
  });
});
Then("the employee can see the declined decision reason {string}", async ({ workforceScenario }, reason: string) => {
  expect(workforceScenario.employeeCorrectionOutcomeResult).toMatchObject({
    ok: true,
    value: { reasons: [reason] },
  });
});


Then("the employee's occupation remains {string}", async ({ workforceScenario }, occupation: string) => {
  await workforceScenario.reviewOwnEmployeeProfile();
  expect(workforceScenario.employeeOwnProfileResult).toMatchObject({
    ok: true,
    value: { occupation },
  });
});

Then("the authorized record owner can see the declined decision and its reason.", async ({ workforceScenario }) => {
  expect(workforceScenario.employeeCorrectionDecisionResult).toMatchObject({
    ok: true,
    value: { outcome: "declined", reasons: ["The supporting record does not confirm the value."] },
  });
});
Given("an employee has submitted an occupation correction under an all-of policy using a reusable one-of group with two approvers", async ({ workforceScenario }) => {
  await workforceScenario.prepareNestedApprovalCorrection();
  await workforceScenario.submitNestedApprovalCorrection();
});

When("the first approver in the one-of group approves with reason {string}", async ({ workforceScenario }, reason: string) => {
  await workforceScenario.decideCorrectionAsApprover(workforceScenario.correctionApprovers.first, "approved", reason);
});

Then("the employee sees the correction approved, with occupation {string} and that reason", async ({ workforceScenario }, occupation: string) => {
  expect(workforceScenario.correctionApprovalDecisionResult).toMatchObject({ ok: true });
  expect(await workforceScenario.employeeCorrectionApprovalStatus()).toMatchObject({
    ok: true,
    value: {
      status: "corrected",
      field: "occupation",
      proposedValue: occupation,
      reasons: ["The supporting record confirms the occupation."],
    },
  });
  await workforceScenario.reviewOwnEmployeeProfile();
  expect(workforceScenario.employeeOwnProfileResult).toMatchObject({
    ok: true,
    value: { occupation },
  });
});

Then("remaining approvers cannot decide the completed correction", async ({ workforceScenario }) => {
  await workforceScenario.tryRemainingApproverDecision();
  expect(workforceScenario.correctionFinalityAttempt).toMatchObject({
    ok: false,
    error: { code: "conflict" },
  });
});

When("every member of the one-of group rejects with their reasons", async ({ workforceScenario }) => {
  const reasons = [
    "The submitted record does not establish the occupation.",
    "The manager's record supports the existing occupation.",
  ];
  await workforceScenario.decideCorrectionAsApprover(workforceScenario.correctionApprovers.first, "rejected", reasons[0]);
  expect(await workforceScenario.employeeCorrectionApprovalStatus()).toMatchObject({
    ok: true,
    value: { status: "pending" },
  });
  await workforceScenario.decideCorrectionAsApprover(workforceScenario.correctionApprovers.remaining, "rejected", reasons[1]);
});

Then("the employee sees the correction declined with every rejection reason", async ({ workforceScenario }) => {
  expect(workforceScenario.correctionApprovalDecisionResult).toMatchObject({ ok: true });
  const status = await workforceScenario.employeeCorrectionApprovalStatus();
  expect(status).toMatchObject({
    ok: true,
    value: {
      status: "declined",
      reasons: expect.arrayContaining([
        "The submitted record does not establish the occupation.",
        "The manager's record supports the existing occupation.",
      ]),
    },
  });
  expect(status?.ok && status.value.reasons).toHaveLength(2);
});
Given("an approved contractor engagement identifies the responsible organization along with work details", async ({ workforceScenario }) => {
  await workforceScenario.confirmContractorEngagementDetails();
});

When("an authorized administrator records the contractor profile", async ({ workforceScenario }) => {
  await workforceScenario.createContractorProfile();
});

Then("the profile identifies the contractor engagement separately from occupation; unresolved legal classification goes to qualified review.", async ({ workforceScenario }) => {
  expect(workforceScenario.contractorProfileResult).toMatchObject({
    ok: true,
    value: {
      ...workforceScenario.contractorProfileDetails,
      organizationId: workforceScenario.organizationId,
      engagementCategory: "contractor",
      legalClassification: null,
    },
  });
  expect(await workforceScenario.pendingClassificationReviews()).toMatchObject({
    ok: true,
    value: [{ profileId: workforceScenario.contractorProfileId, status: "pending" }],
  });
});

Given("an administrator does not have permission to view a restricted worker record", async ({ workforceScenario }) => {
  await workforceScenario.prepareRestrictedEmployeeProfile();
});

When("the administrator requests that record", async ({ workforceScenario }) => {
  await workforceScenario.requestRestrictedEmployeeProfile();
});

Then("the restricted information is not disclosed; the administrator can see that access was denied.", async ({ workforceScenario }) => {
  expect(workforceScenario.restrictedEmployeeProfileResult).toMatchObject({
    ok: false,
    error: { code: "forbidden" },
  });
  expect(JSON.stringify(workforceScenario.restrictedEmployeeProfileResult)).not.toContain(workforceScenario.employeeProfileDetails.personId);
});

Given("an approved change names a new manager together with a work location for a worker", async ({ workforceScenario }) => {
  await workforceScenario.prepareAssignmentChange();
});

When("an authorized administrator records the change", async ({ workforceScenario }) => {
  await workforceScenario.recordApprovedAssignmentChange();
});

Then("the approved change sets the worker's current manager, along with the work location; authorized reviewers can still access the prior assignment.", async ({ workforceScenario }) => {
  expect(workforceScenario.assignmentUpdateResult).toMatchObject({ ok: true });
  expect(await workforceScenario.currentEmployeeProfile()).toMatchObject({
    ok: true,
    value: {
      managerId: workforceScenario.assignmentChange.managerId,
      workLocation: workforceScenario.assignmentChange.workLocation,
    },
  });
  expect(await workforceScenario.priorEmployeeAssignments()).toMatchObject({
    ok: true,
    value: [{
      profileId: workforceScenario.employeeProfileId,
      previousManagerId: workforceScenario.employeeProfileDetails.managerId,
      previousWorkLocation: workforceScenario.employeeProfileDetails.workLocation,
    }],
  });
});


Given("an authorized administrator has verified a correction request", async ({ workforceScenario }) => {
  await workforceScenario.prepareVerifiedCorrection();
});

When("the administrator corrects the worker record", async ({ workforceScenario }) => {
  await workforceScenario.recordVerifiedCorrection();
});

Then("the current profile shows corrected information; authorized reviewers can identify the correction decision, including its date.", async ({ workforceScenario }) => {
  expect(workforceScenario.correctionResult).toMatchObject({ ok: true });
  expect(await workforceScenario.currentEmployeeProfile()).toMatchObject({
    ok: true,
    value: workforceScenario.correctionDetails.correctedProfile,
  });
  expect(await workforceScenario.employeeProfileCorrectionHistory()).toMatchObject({
    ok: true,
    value: [{
      profileId: workforceScenario.employeeProfileId,
      decisionDate: workforceScenario.correctionDetails.decisionDate,
      previousProfile: workforceScenario.employeeProfileDetails,
      correctedProfile: workforceScenario.correctionDetails.correctedProfile,
    }],
  });
});
Given("a workforce record has reached a locally defined retention review date", async ({ workforceScenario }) => {
  await workforceScenario.prepareRetentionReview();
});

When("an authorized records owner reviews the record", async ({ workforceScenario }) => {
  await workforceScenario.recordRetentionReview();
});

Then("the owner can see the applicable retention basis, including the review outcome; this generic workflow does not by itself warrant deleting the record.", async ({ workforceScenario }) => {
  const review = workforceScenario.retentionReviewResult;
  expect(review).toMatchObject({
    ok: true,
    value: {
      reviewDate: workforceScenario.retentionReviewInput.reviewDate,
      retentionBasis: workforceScenario.retentionBasis,
      reviewOutcome: workforceScenario.retentionOutcome,
    },
  });
  expect(workforceScenario.employeeProfileId).toBeDefined();
});
Given("a worker's submitted details conflict with an approved organization record", async ({ workforceScenario }) => {
  await workforceScenario.prepareConflictingDetails();
});

When("an administrator reviews the proposed change", async ({ workforceScenario }) => {
  await workforceScenario.reviewConflictingDetails();
});

Then("the conflicting values, with their recorded sources, are available for comparison; the current record remains unchanged until an authorized decision.", async ({ workforceScenario }) => {
  expect(workforceScenario.conflictingDetailsResult).toMatchObject({
    ok: true,
    value: {
      existingValues: workforceScenario.conflictingDetails.existingValues,
      existingSource: workforceScenario.conflictingDetails.existingSource,
      proposedValues: workforceScenario.conflictingDetails.proposedValues,
      proposedSource: workforceScenario.conflictingDetails.proposedSource,
    },
  });
  expect(await workforceScenario.currentEmployeeProfile()).toMatchObject({
    ok: true,
    value: workforceScenario.conflictingDetails.existingValues,
  });
});
Given("an approved change to a worker's manager, position, or location has a future effective date", async ({ workforceScenario }) => {
  await workforceScenario.prepareFutureAssignmentChange();
});

When("an administrator records the change", async ({ workforceScenario }) => {
  await workforceScenario.recordFutureAssignmentChange();
});

Then("the current assignment remains visible until that effective date; authorized reviewers can see the approved future change.", async ({ workforceScenario }) => {
  expect(await workforceScenario.currentEmployeeProfile()).toMatchObject({
    ok: true,
    value: {
      managerId: workforceScenario.employeeProfileDetails.managerId,
      workLocation: workforceScenario.employeeProfileDetails.workLocation,
    },
  });
  expect(await workforceScenario.currentEmployeeProfile(
    new Date(`${workforceScenario.futureAssignmentChange.effectiveDate}T00:00:00.000Z`),
  )).toMatchObject({
    ok: true,
    value: {
      managerId: workforceScenario.futureAssignmentChange.managerId,
      workLocation: workforceScenario.futureAssignmentChange.workLocation,
    },
  });
  expect(await workforceScenario.scheduledEmployeeAssignments()).toMatchObject({
    ok: true,
    value: [{
      effectiveDate: workforceScenario.futureAssignmentChange.effectiveDate,
      managerId: workforceScenario.futureAssignmentChange.managerId,
      workLocation: workforceScenario.futureAssignmentChange.workLocation,
    }],
  });
});
Given("a proposed workforce profile matches key details in an existing profile", async ({ workforceScenario }) => {
  await workforceScenario.preparePossibleDuplicateProfile();
});

When("an administrator attempts to create the profile", async ({ workforceScenario }) => {
  await workforceScenario.attemptDuplicateEmployeeProfileCreation();
});

Then("the administrator sees a possible match before finalizing a second profile.", async ({ workforceScenario }) => {
  expect(workforceScenario.duplicateProfileCreationResult).toMatchObject({
    ok: false,
    error: {
      code: "conflict",
      details: {
        possibleMatch: true,
      },
    },
  });
});

Then("neither profile is merged without an authorized decision.", async ({ workforceScenario }) => {
  expect(workforceScenario.employeeProfileId).toBeDefined();
  expect(await workforceScenario.currentEmployeeProfile()).toMatchObject({
    ok: true,
    value: {
      id: workforceScenario.employeeProfileId,
      managerId: workforceScenario.employeeProfileDetails.managerId,
      workLocation: workforceScenario.employeeProfileDetails.workLocation,
    },
  });
});
Given("an approved change moves a worker relationship from active to ended on a stated date", async ({ workforceScenario }) => {
  await workforceScenario.prepareApprovedWorkerStatusChange();
});

When("an authorized administrator records the status change", async ({ workforceScenario }) => {
  await workforceScenario.recordApprovedWorkerStatusChange();
});

Then("the record shows the stated status alongside its effective date; authorized reviewers can still access the prior status.", async ({ workforceScenario }) => {
  expect(workforceScenario.workerStatusChangeResult).toMatchObject({
    ok: true,
    value: {
      previousStatus: "active",
      status: "ended",
      effectiveDate: workforceScenario.workerStatusChange.effectiveDate,
    },
  });
  expect(await workforceScenario.workerStatusHistory()).toMatchObject({
    ok: true,
    value: [{
      previousStatus: "active",
      status: "ended",
      effectiveDate: workforceScenario.workerStatusChange.effectiveDate,
    }],
  });
});

Given('an approved worker change was entered after its effective date', async ({ workforceScenario }) => {
  await workforceScenario.prepareApprovedWorkerStatusChange(true);
  expect(await workforceScenario.scheduledEmployeeAssignments()).toMatchObject({
    ok: true, value: [{ id: expect.any(String), effectiveDate: workforceScenario.futureAssignmentChange.effectiveDate }],
  });
});

When('an authorized administrator records the late change', async ({ workforceScenario }) => {
  const change = workforceScenario.lateWorkerStatusChange;
  await workforceScenario.recordApprovedWorkerStatusChange(change, false);
  expect(workforceScenario.workerStatusChangeResult).toEqual({ ok: false, error: { code: 'forbidden' } });
  await workforceScenario.recordApprovedWorkerStatusChange({ ...change, decisionDate: '2026-02-30' });
  expect(workforceScenario.workerStatusChangeResult).toEqual({ ok: false, error: { code: 'invalid_input' } });
  expect(await workforceScenario.workerStatusHistory()).toEqual({ ok: true, value: [] });
  await workforceScenario.recordApprovedWorkerStatusChange(change);
  expect(workforceScenario.workerStatusChangeResult).toMatchObject({ ok: true });
});

Then('the record shows the decision date alongside the effective date; it identifies any affected downstream work for review.', async ({ workforceScenario }) => {
  const scheduled = await workforceScenario.scheduledEmployeeAssignments();
  if (!scheduled.ok) throw new Error('Expected a scheduled assignment');
  const [assignment] = scheduled.value as Array<{ id: string }>;
  const { effectiveDate, decisionDate, recordedAt } = workforceScenario.lateWorkerStatusChange;
  expect(await workforceScenario.workerStatusHistory()).toEqual({
    ok: true,
    value: [{
      id: expect.any(String),
      profileId: workforceScenario.employeeProfileId,
      previousStatus: 'active', status: 'ended', effectiveDate, decisionDate, recordedAt,
      affectedAssignmentIds: [assignment.id],
    }],
  });
  await workforceScenario.recordApprovedWorkerStatusChange(workforceScenario.lateWorkerStatusChange);
  expect(workforceScenario.workerStatusChangeResult).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.workerStatusHistory()).toMatchObject({ ok: true, value: [{ decisionDate }] });
});

Given('a contractor has an active workforce profile', async ({ workforceScenario }) => {
  await workforceScenario.confirmContractorEngagementDetails();
  await workforceScenario.createContractorProfile();
  expect(workforceScenario.contractorProfileResult).toMatchObject({ ok: true });
  expect(await workforceScenario.readOwnContractorProfile()).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.linkContractorAccount(false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforceScenario.linkContractorAccount()).toEqual({ ok: true, value: true });
  expect(await workforceScenario.linkContractorAccount()).toEqual({ ok: false, error: { code: 'conflict' } });
});

When('the contractor reviews the profile', async ({ workforceScenario }) => {
  expect(await workforceScenario.readOwnContractorProfile()).toMatchObject({ ok: true });
  expect(await workforceScenario.readOwnContractorProfile('unlinked')).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.readOwnContractorProfile('other_organization')).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.readOwnContractorProfile('client')).toEqual({ ok: false, error: { code: 'forbidden' } });
});

Then('the contractor can see the profile information available to them; any information needing correction is identifiable.', async ({ workforceScenario }) => {
  const { workDetails, occupation } = workforceScenario.contractorProfileDetails;
  expect(await workforceScenario.readOwnContractorProfile()).toEqual({
    ok: true,
    value: { workDetails, occupation, engagementCategory: 'contractor', correctionFields: ['workDetails', 'occupation'] },
  });
});

const correctedContractorOccupation = 'Payroll implementation consultant';

Given('a contractor believes a personal detail in the workforce profile is inaccurate', async ({ workforceScenario }) => {
  await workforceScenario.confirmContractorEngagementDetails();
  await workforceScenario.createContractorProfile();
  expect(await workforceScenario.linkContractorAccount()).toEqual({ ok: true, value: true });
  expect(await workforceScenario.readOwnContractorProfile()).toMatchObject({
    ok: true, value: { occupation: workforceScenario.contractorProfileDetails.occupation },
  });
});

When('the contractor submits a correction request with the accurate detail', async ({ workforceScenario }) => {
  expect(await workforceScenario.submitContractorCorrection(correctedContractorOccupation, false)).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  expect(await workforceScenario.submitContractorCorrection('  ')).toEqual({ ok: false, error: { code: 'invalid_input' } });
  const submitted = await workforceScenario.submitContractorCorrection(correctedContractorOccupation);
  if (!submitted.ok) throw new Error('Expected a pending contractor correction request');
  workforceScenario.contractorCorrectionRequestId = submitted.value.id;
  expect(await workforceScenario.submitContractorCorrection('Different occupation')).toEqual({ ok: false, error: { code: 'conflict' } });
});

Then('an authorized record owner can review the request; its status is visible to the contractor while awaiting a decision.', async ({ workforceScenario }) => {
  const expectedRequest = {
    id: workforceScenario.contractorCorrectionRequestId,
    field: 'occupation', proposedValue: correctedContractorOccupation, status: 'pending',
  };
  expect(await workforceScenario.reviewContractorCorrections()).toEqual({ ok: true, value: [expectedRequest] });
  expect(await workforceScenario.reviewContractorCorrections(false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforceScenario.reviewContractorCorrections(true, false)).toEqual({ ok: true, value: [] });
  expect(await workforceScenario.readOwnContractorCorrection()).toEqual({ ok: true, value: expectedRequest });
  expect(await workforceScenario.readOwnContractorCorrection(false)).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.readOwnContractorProfile()).toMatchObject({
    ok: true, value: { occupation: workforceScenario.contractorProfileDetails.occupation },
  });
});

Given('a contractor is signed in to the workforce record service', async ({ workforceScenario }) => {
  await workforceScenario.confirmContractorEngagementDetails();
  await workforceScenario.createContractorProfile();
  expect(await workforceScenario.linkContractorAccount()).toEqual({ ok: true, value: true });
  await workforceScenario.createOtherContractorProfile();
});

When("the contractor requests another person's profile", async ({ workforceScenario }) => {
  expect(await workforceScenario.reviewContractorProfile(workforceScenario.contractorProfileId)).toEqual({
    ok: true,
    value: {
      access: 'available',
      profile: {
        workDetails: workforceScenario.contractorProfileDetails.workDetails,
        occupation: workforceScenario.contractorProfileDetails.occupation,
        engagementCategory: 'contractor',
        correctionFields: ['workDetails', 'occupation'],
      },
    },
  });
  expect(await workforceScenario.reviewContractorProfile(workforceScenario.otherContractorProfileId)).toMatchObject({
    ok: true, value: { access: 'unavailable' },
  });
});

Then("the other person's profile information is not disclosed; an unavailable message appears to the contractor.", async ({ workforceScenario }) => {
  const unavailable = { ok: true, value: { access: 'unavailable', message: 'Contractor profile unavailable.' } };
  expect(await workforceScenario.reviewContractorProfile(workforceScenario.otherContractorProfileId)).toEqual(unavailable);
  expect(await workforceScenario.reviewContractorProfile(randomUUID())).toEqual(unavailable);
});

const requestedEmployeeInformation = 'The identifier used for my reporting manager';

Given('an employee cannot see a personal-data item they believe the organization holds', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  await workforceScenario.reviewOwnEmployeeProfile();
  expect(workforceScenario.employeeOwnProfileResult).toMatchObject({ ok: true });
  expect(JSON.stringify(workforceScenario.employeeOwnProfileResult)).not.toContain(workforceScenario.employeeProfileDetails.managerId);
});

When('the employee submits a request for access to that data', async ({ workforceScenario }) => {
  expect(await workforceScenario.submitOwnEmployeeInformationRequest(requestedEmployeeInformation, true)).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  const result = await workforceScenario.submitOwnEmployeeInformationRequest(requestedEmployeeInformation);
  if (!result.ok) throw new Error('Expected a routed employee information request');
  workforceScenario.employeeInformationRequestId = result.value.requestId;
  expect(result.value).toEqual({
    requestId: expect.any(String), route: 'personal_data_access_review', status: 'pending',
  });
});

Then("the request is routed under the applicable access process; the employee receives an outcome without exposing another person's data.", async ({ workforceScenario }) => {
  const requestId = workforceScenario.employeeInformationRequestId;
  expect(await workforceScenario.reviewEmployeeInformationQueue()).toEqual({
    ok: true,
    value: [{
      requestId, employeeProfileId: workforceScenario.employeeProfileId,
      requestedInformation: requestedEmployeeInformation, submittedAt: expect.any(Date),
    }],
  });
  expect(await workforceScenario.reviewEmployeeInformationQueue(false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforceScenario.reviewEmployeeInformationQueue(true, false)).toEqual({ ok: true, value: [] });
  expect(await workforceScenario.readOwnEmployeeInformationRequest()).toEqual({
    ok: true, value: { requestId, route: 'personal_data_access_review', status: 'pending' },
  });
  expect(await workforceScenario.decideEmployeeInformationRequest('provided_separately', true)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.decideEmployeeInformationRequest('unavailable')).toEqual({ ok: true, value: true });
  expect(await workforceScenario.decideEmployeeInformationRequest('provided_separately')).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.reviewEmployeeInformationQueue()).toEqual({ ok: true, value: [] });
  expect(await workforceScenario.readOwnEmployeeInformationRequest(true)).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.readOwnEmployeeInformationRequest()).toEqual({
    ok: true, value: { requestId, route: 'personal_data_access_review', status: 'decided', outcome: 'unavailable' },
  });
});

Given('the employee finds an error in personal information submitted during onboarding', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnProfileCorrectionRequest();
  await workforceScenario.reviewOwnEmployeeProfile();
  expect(workforceScenario.employeeOwnProfileResult).toMatchObject({
    ok: true, value: { occupation: workforceScenario.employeeProfileDetails.occupation },
  });
  expect(workforceScenario.employeeProfileDetails.occupation)
    .not.toBe(workforceScenario.employeeCorrectionRequestDetails.proposedValue);
});

When('the employee asks the responsible contact to correct it', async ({ workforceScenario }) => {
  await workforceScenario.submitOwnProfileCorrectionRequest();
  expect(workforceScenario.ownProfileCorrectionRequestResult).toMatchObject({
    ok: true, value: { ...workforceScenario.employeeCorrectionRequestDetails, status: 'pending' },
  });
  expect(await workforceScenario.pendingOwnProfileCorrectionRequestsForRecordOwner()).toMatchObject({
    ok: true, value: [{ ...workforceScenario.employeeCorrectionRequestDetails, status: 'pending' }],
  });
});

Then('the employee can identify the request status or route for resolving a disputed correction', async ({ workforceScenario }) => {
  const reason = 'The onboarding record owner needs further documentation to confirm the requested occupation.';
  await workforceScenario.declineOwnProfileCorrectionRequest(reason);
  expect(workforceScenario.employeeCorrectionOutcomeResult).toMatchObject({
    ok: true,
    value: { ...workforceScenario.employeeCorrectionRequestDetails, status: 'declined', reasons: [reason] },
  });
  await workforceScenario.reviewOwnEmployeeProfile();
  expect(workforceScenario.employeeOwnProfileResult).toMatchObject({
    ok: true, value: { occupation: workforceScenario.employeeProfileDetails.occupation },
  });
});
