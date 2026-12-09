import { expect } from '@playwright/test';
import { Given, When, Then } from '../../support/fixtures';

Given('a hiring need has an approved role, budget, location; decision authority is in place', async ({ recruitingScenario }) => {
  await recruitingScenario.setUpApprovedNeed();
});

When('a recruiter opens the requisition for candidate sourcing', async ({ recruitingScenario }) => {
  await recruitingScenario.openRequisition();
});

Then('the recruiter can see the approved role details; the hiring manager can see that sourcing has started', async ({ recruitingScenario }) => {
  expect(recruitingScenario.result).toMatchObject({
    ok: true,
    value: {
      ...recruitingScenario.approvedNeed,
      status: 'sourcing',
    },
  });
  expect(await recruitingScenario.getHiringManagerView()).toMatchObject({ ok: true, value: { status: 'sourcing' } });
});

Given('an open requisition has approved essential criteria; an accessible application route is available', async ({ recruitingScenario }) => {
  await recruitingScenario.prepareApprovedVacancyPublication();
});

When('a recruiter publishes the vacancy', async ({ recruitingScenario }) => {
  await recruitingScenario.publishVacancy();
});

Given('a candidate opens a vacancy after its stated closing time', async ({ recruitingScenario }) => {
  await recruitingScenario.prepareClosedVacancyApplication();
  expect(recruitingScenario.published).toMatchObject({ ok: true });
});

When('the candidate tries to submit an application', async ({ recruitingScenario }) => {
  await recruitingScenario.submitClosedVacancyApplication();
});

Then('the candidate is told that applications are closed; no submission confirmation is shown', async ({ recruitingScenario }) => {
  expect(await recruitingScenario.getCandidateView()).toMatchObject({
    ok: true, value: { closesAt: new Date('2026-01-02T00:00:00.000Z') },
  });
  expect(recruitingScenario.candidateApplication).toMatchObject({
    ok: false, error: { code: 'conflict', details: { reason: 'applications_closed' } },
  });
  expect(await recruitingScenario.hasCandidateApplicationRecord()).toBe(false);
});

Given('a candidate has an active application', async ({ recruitingScenario }) => {
  await recruitingScenario.prepareCandidateWithdrawal();
});

When('the candidate withdraws from the vacancy', async ({ recruitingScenario }) => {
  await recruitingScenario.withdrawCandidateApplication();
});

Then('the candidate receives confirmation; the application is no longer presented as active', async ({ recruitingScenario }) => {
  const withdrawal = recruitingScenario.candidateWithdrawal;
  expect(recruitingScenario.candidateWithdrawalError).toBeUndefined();
  expect(withdrawal?.ok).toBe(true);
  if (!withdrawal?.ok) return;
  expect(withdrawal.value).toMatchObject({
    applicationId: recruitingScenario.candidateApplication?.ok ? recruitingScenario.candidateApplication.value.id : undefined,
    status: 'withdrawn',
  });
  expect(withdrawal.value.withdrawnAt).toBeInstanceOf(Date);
  expect(await recruitingScenario.hasRetainedWithdrawnApplication()).toBe(true);
});

Then('candidates can review the role requirements, application steps; an access-needs contact route is provided', async ({ recruitingScenario }) => {
  expect(recruitingScenario.published).toMatchObject({
    ok: true,
    value: {
      roleTitle: 'People Operations Manager',
      location: 'Denver, Colorado',
      essentialCriteria: ['Employee relations experience', 'HR operations leadership'],
      applicationSteps: ['Submit a resume', 'Complete the online application'],
      applicationRoute: 'https://jobs.example.test/apply/people-operations-manager',
      accessNeedsContact: 'https://jobs.example.test/accessibility',
    },
  });
  expect(await recruitingScenario.getCandidateView()).toEqual(recruitingScenario.published);
});

Given('applicants are being assessed against criteria set for the vacancy', async ({ recruitingScenario }) => {
  await recruitingScenario.prepareShortlistAssessment();
});

When('a recruiter records a shortlist decision', async ({ recruitingScenario }) => {
  await recruitingScenario.recordShortlistDecision();
});

Then('the recorded reason refers to job-related evidence; the same criteria are available for each applicant', async ({ recruitingScenario }) => {
  expect(recruitingScenario.shortlistDecision).toMatchObject({
    ok: true,
    value: {
      decision: 'shortlisted',
      reason: 'The recorded evidence supports the job-related criteria.',
      criteria: ['Employee relations experience', 'HR operations leadership'],
      evidence: [
        { criterion: 'Employee relations experience', evidence: 'Led employee relations case reviews.' },
        { criterion: 'HR operations leadership', evidence: 'Managed HR operations service delivery.' },
      ],
    },
  });
  const candidateView = await recruitingScenario.getCandidateView();
  expect(candidateView).toMatchObject({ ok: true, value: { essentialCriteria: ['Employee relations experience', 'HR operations leadership'] } });
});
Given('a candidate requests an interview or assessment adjustment; a named accommodation coordinator is assigned', async ({ recruitingScenario }) => {
  await recruitingScenario.prepareAccommodationRequest();
});

When('a recruiter arranges the selection step', async ({ recruitingScenario }) => {
  await recruitingScenario.recordShortlistDecision();
});

Then('the request is handled privately; the candidate is assessed against the role criteria', async ({ recruitingScenario }) => {
  expect(recruitingScenario.accommodationRequest).toMatchObject({
    ok: true,
    value: {
      requestedAdjustment: 'Use a screen-reader-compatible assessment format',
      selectionLogistics: 'Provide the accessible format before the assessment',
    },
  });
  expect(await recruitingScenario.getAccommodationRequestAsCoordinator()).toMatchObject({
    ok: true,
    value: { requestedAdjustment: 'Use a screen-reader-compatible assessment format' },
  });
  expect(await recruitingScenario.getAccommodationRequestAsRecruiter()).toEqual({
    ok: false,
    error: { code: 'forbidden' },
  });
  expect(await recruitingScenario.submitAccommodationRequestAsAnotherCandidate()).toEqual({
    ok: false,
    error: { code: 'not_found' },
  });
  expect(recruitingScenario.shortlistDecision).toMatchObject({
    ok: true,
    value: {
      decision: 'shortlisted',
      criteria: ['Employee relations experience', 'HR operations leadership'],
      evidence: [
        { criterion: 'Employee relations experience', evidence: 'Led employee relations case reviews.' },
        { criterion: 'HR operations leadership', evidence: 'Managed HR operations service delivery.' },
      ],
    },
  });
});
Given('a candidate is invited to an interview or assessment', async ({ recruitingScenario }) => {
  await recruitingScenario.prepareAccommodationInvitation();
});

When('the candidate asks for an adjustment to participate', async ({ recruitingScenario }) => {
  await recruitingScenario.submitAccommodationRequest();
});

When('the assigned coordinator responds with an arrangement', async ({ recruitingScenario }) => {
  await recruitingScenario.respondToAccommodationRequest();
});
Then('the candidate receives a private response about arranging the request without disclosing it to other candidates', async ({ recruitingScenario }) => {
  expect(await recruitingScenario.getAccommodationResponseAsCandidate()).toMatchObject({
    ok: true,
    value: {
      requestId: expect.any(String),
      message: 'Please arrive 15 minutes early; an accessible format will be ready.',
      coordinatorPrincipalId: expect.any(String),
      respondedAt: expect.any(Date),
    },
  });
  expect(await recruitingScenario.getAccommodationResponseAsAnotherCandidate()).toEqual({
    ok: false,
    error: { code: 'not_found' },
  });
});

Given('a candidate has completed the announced selection stages', async ({ recruitingScenario }) => {
  await recruitingScenario.prepareAssessmentOutcome();
});

When('a recruiter records the assessment outcome', async ({ recruitingScenario }) => {
  await recruitingScenario.recordAssessmentOutcome();
});

Then('the decision record shows the criteria, evidence, outcome, along with any required reviewer', async ({ recruitingScenario }) => {
  expect(recruitingScenario.assessmentDecision).toMatchObject({
    ok: true,
    value: {
      criteria: ['Employee relations experience', 'HR operations leadership'],
      evidence: [
        { criterion: 'Employee relations experience', evidence: 'Led employee relations case reviews.' },
        { criterion: 'HR operations leadership', evidence: 'Managed HR operations service delivery.' },
      ],
      outcome: 'Advance to final interview',
      requiredReviewerId: recruitingScenario.approvedNeed.hiringManagerId,
    },
  });
});
Given('interviewers have assessed candidates using the announced criteria', async ({ recruitingScenario }) => {
  await recruitingScenario.prepareHiringManagerRecommendation();
});

When('a hiring manager recommends a candidate', async ({ recruitingScenario }) => {
  await recruitingScenario.recommendCandidate();
});

Then('the recommendation cites role-related evidence; required approval remains outstanding', async ({ recruitingScenario }) => {
  const assessment = recruitingScenario.assessmentDecision;
  const recommendation = recruitingScenario.managerRecommendation;
  expect(assessment).toMatchObject({
    ok: true,
    value: {
      criteria: ['Employee relations experience', 'HR operations leadership'],
      evidence: [
        { criterion: 'Employee relations experience', evidence: 'Led employee relations case reviews.' },
        { criterion: 'HR operations leadership', evidence: 'Managed HR operations service delivery.' },
      ],
    },
  });
  expect(recommendation).toMatchObject({
    ok: true,
    value: {
      decision: 'selected',
      recordedBy: recruitingScenario.approvedNeed.hiringManagerId,
    },
  });
  if (!assessment?.ok || !recommendation?.ok) {
    throw new Error('Expected the recommendation and assessment to be recorded');
  }
  expect(recommendation.value.applicationId).toBe(assessment.value.applicationId);
  expect(await recruitingScenario.hasPendingManagerRecommendationApproval()).toBe(true);
});

Given('a requisition does not have the approval required by the organization', async ({ recruitingScenario }) => {
  await recruitingScenario.requireApprovalBeforePublication();
});

When('a recruiter attempts to publish the vacancy', async ({ recruitingScenario }) => {
  await recruitingScenario.publishVacancy();
});

Then('the vacancy remains unpublished; the recruiter can see which approval is missing', async ({ recruitingScenario }) => {
  expect(recruitingScenario.published).toMatchObject({
    ok: false,
    error: {
      code: 'conflict',
      details: { missingApprovals: ['Hiring manager approval'] },
    },
  });
  expect(await recruitingScenario.hasPublishedVacancyForRequisition()).toBe(false);
});
Given('the selection decision, along with the offer terms, has the required approvals', async ({ recruitingScenario }) => {
  await recruitingScenario.prepareApprovedOffer();
});

When('a recruiter sends the offer to the selected candidate', async ({ recruitingScenario }) => {
  await recruitingScenario.sendApprovedOffer();
});

Then('the candidate can review the terms, then respond; the recruiter can see the response status', async ({ recruitingScenario }) => {
  await recruitingScenario.candidateReviewsAndResponds();
  expect(recruitingScenario.candidateOfferReview).toMatchObject({
    ok: true,
    value: {
      title: 'Employment offer: People Operations Manager',
      document: 'Role: People Operations Manager\nLocation: Denver, Colorado\nAnnual salary: USD 128,000\nStart date: 2026-02-02\nEmployment type: Full-time',
    },
  });
  expect(recruitingScenario.offerResponseStatus).toMatchObject({
    ok: true,
    value: { status: 'accepted' },
  });
});

Given('a hiring record is subject to a pending discrimination charge or litigation', async ({ recruitingScenario }) => {
  await recruitingScenario.preparePendingClaimHold();
});

When('its ordinary deletion date arrives', async ({ recruitingScenario }) => {
  await recruitingScenario.ordinaryDeletionDateArrives();
});

Then('the record remains preserved until the applicable preservation duty ends', async ({ recruitingScenario }) => {
  expect(await recruitingScenario.isHeldRequisitionPreserved()).toBe(true);
});
