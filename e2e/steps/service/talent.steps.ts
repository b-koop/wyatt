import { randomUUID } from 'node:crypto';
import type { TalentScenario } from '../../support/talent-scenario';
import { expect } from '@playwright/test';
import { Given, When, Then } from '../../support/fixtures';

Given('a worker has completed assigned learning', async ({ talentScenario }) => {
  await talentScenario.setUpWorker();
});

When('the completion is recorded', async ({ talentScenario }) => {
  await talentScenario.recordLearningCompletion();
});

Then('the worker can see the learning status, including the recorded completion date', async ({ talentScenario }) => {
  expect(talentScenario.recordedLearningCompletion).toMatchObject({
    ok: true,
    value: {
      ...talentScenario.learningCompletion,
      status: 'completed',
    },
  });
});

Given('a worker; their manager is discussing current role expectations', async ({ talentScenario }) => {
  await talentScenario.setUpWorker('talent.objective.record.own');
});

When('they agree an objective with a measure; a review date follows', async ({ talentScenario }) => {
  await talentScenario.recordOwnPerformanceObjective();
});

Then('the worker can see the objective, including its success measure', async ({ talentScenario }) => {
  expect(talentScenario.recordedOwnPerformanceObjective).toMatchObject({
    ok: true,
    value: talentScenario.performanceObjective,
  });
});

Given('a manager has shared a performance review with the worker', async ({ talentScenario }) => {
  await talentScenario.setUpWorker('talent.review.response.record.own');
});

When('the worker submits comments that dispute a factual statement', async ({ talentScenario }) => {
  await talentScenario.recordOwnPerformanceReviewResponse();
});

Then("the review shows the worker's response alongside the disputed statement", async ({ talentScenario }) => {
  expect(talentScenario.recordedOwnPerformanceReviewResponse).toMatchObject({
    ok: true,
    value: talentScenario.performanceReviewResponse,
  });
});

Given('required learning is assigned in a format the worker cannot access', async ({ talentScenario }) => {
  await talentScenario.setUpWorker('talent.learning.access_barrier.report.own');
});

When('the worker reports the access barrier', async ({ talentScenario }) => {
  await talentScenario.reportOwnLearningAccessBarrier();
});

Then('the assignment remains visibly unresolved. The worker can see that support is needed', async ({ talentScenario }) => {
  expect(talentScenario.recordedOwnLearningAccessBarrier).toMatchObject({
    ok: true,
    value: {
      ...talentScenario.learningAccessBarrier,
      status: 'unresolved',
      supportNeeded: true,
    },
  });
});

Given('a worker has challenged a factual item in a performance record', async ({ talentScenario }) => {
  await talentScenario.setUpAdministrator();
});

When('an authorized administrator records a correction', async ({ talentScenario }) => {
  await talentScenario.recordPerformanceRecordCorrection();
});

Then('the current record reflects the correction. It preserves an understandable record of the change', async ({ talentScenario }) => {
  expect(talentScenario.recordedPerformanceRecordCorrection).toMatchObject({
    ok: true,
    value: {
      recordReference: talentScenario.performanceRecordCorrection.recordReference,
      currentStatement: talentScenario.performanceRecordCorrection.correctedStatement,
      correctionHistory: [{
        previousStatement: talentScenario.performanceRecordCorrection.disputedStatement,
        correctedStatement: talentScenario.performanceRecordCorrection.correctedStatement,
      }],
    },
  });
});
Given('a worker has agreed objectives; feedback is dated, and the worker responds to a disputed statement', async ({ talentScenario }) => {
  await talentScenario.setUpManagerPerformanceReview();
});

When('the manager completes a performance review', async ({ talentScenario }) => {
  await talentScenario.completePerformanceReview();
});

Then('the completed review shows the worker\'s disputed statement and response, alongside manager evidence, outcome, and agreed next steps', async ({ talentScenario }) => {
  expect(talentScenario.recordedPerformanceReview).toMatchObject({
    ok: true,
    value: {
      reviewReference: talentScenario.performanceReview.reviewReference,
      objective: talentScenario.performanceObjective,
      feedbackDate: talentScenario.performanceReview.feedbackDate,
      evidence: talentScenario.performanceReview.evidence,
      outcome: talentScenario.performanceReview.outcome,
      workerComments: [{
        disputedStatement: talentScenario.performanceReviewResponse.disputedStatement,
        response: talentScenario.performanceReviewResponse.response,
      }],
      agreedNextSteps: talentScenario.performanceReview.agreedNextSteps,
    },
  });
});

Given('a worker, together with their manager, has identified a skill to develop', async ({ talentScenario }) => {
  await talentScenario.setUpManagerLearningAssignment();
});

When('the manager assigns relevant learning with a due date', async ({ talentScenario }) => {
  await talentScenario.assignDevelopmentLearning();
});

Then('the worker can see the learning purpose; the completion expectation is clear', async ({ talentScenario }) => {
  await talentScenario.readOwnDevelopmentLearningAssignments();
  expect(talentScenario.recordedOwnDevelopmentLearningAssignments).toMatchObject({
    ok: true,
    value: [{
      learningReference: talentScenario.developmentLearningAssignment.learningReference,
      purpose: talentScenario.developmentLearningAssignment.purpose,
      dueDate: talentScenario.developmentLearningAssignment.dueDate,
    }],
  });
});

Given('required learning has been assigned to a worker group', async ({ talentScenario }) => {
  await talentScenario.setUpRequiredLearningGroup();
});

When('an administrator reviews assignment status', async ({ talentScenario }) => {
  await talentScenario.reviewRequiredLearningGroup();
});

Then('the administrator can distinguish completed assignments, pending assignments, plus assignments with blocked access', async ({ talentScenario }) => {
  const byStatus = (left: { status: string }, right: { status: string }) => left.status.localeCompare(right.status);
  const result = talentScenario.reviewedLearningStatuses;
  expect(result?.ok && [...result.value].sort(byStatus)).toEqual([...talentScenario.expectedLearningStatuses].sort(byStatus));
  expect(talentScenario.unauthorizedLearningReview).toEqual({ ok: false, error: { code: 'forbidden' } });
});

Given('a worker has supplied evidence of a job-related qualification', async ({ talentScenario }) => {
  await talentScenario.setUpQualificationAdministrator();
});

When('an authorized administrator records the qualification, including its validity dates', async ({ talentScenario }) => {
  await talentScenario.recordQualificationEvidence();
});

Then("the worker's qualification record shows its source; its current status is also shown", async ({ talentScenario }) => {
  for (const [date, status] of [
    ['2026-02-05', 'upcoming'],
    ['2026-02-06', 'current'],
    ['2026-03-06', 'current'],
    ['2026-03-07', 'expired'],
  ] as const) {
    await expect(talentScenario.readQualificationEvidence(date)).resolves.toMatchObject({
      ok: true,
      value: { ...talentScenario.qualificationEvidence, status },
    });
  }
  await expect(talentScenario.readQualificationEvidence('2026-02-06', false)).resolves.toEqual({
    ok: false,
    error: { code: 'forbidden' },
  });
});

type SuccessionAccounts = Awaited<ReturnType<TalentScenario['setUpSuccessionCoverage']>>;
const successionAccounts = new WeakMap<TalentScenario, SuccessionAccounts>();
const successionReviews = new WeakMap<TalentScenario, Awaited<ReturnType<SuccessionAccounts['talent']['reviewSuccessionCoverage']>>>();

Given('an organization has identified critical roles for continuity planning', async ({ talentScenario }) => {
  const fixture = await talentScenario.setUpSuccessionCoverage();
  const { talent, planner } = fixture;
  successionAccounts.set(talentScenario, fixture);
  const { assessed, appointed, vacant } = talentScenario.successionRoles;
  for (const role of [assessed, appointed, vacant]) {
    expect(await talent.recordCriticalSuccessionRole(planner, role)).toEqual({ ok: true, value: true });
  }
  expect(await talent.recordSuccessionEvidence(planner, {
    roleId: assessed.roleId, kind: 'readiness_assessment', recordReference: talentScenario.readinessReference,
  })).toEqual({ ok: true, value: true });
  const appointment = {
    roleId: appointed.roleId, kind: 'confirmed_appointment', recordReference: talentScenario.appointmentReference,
  } as const;
  expect(await talent.recordSuccessionEvidence(planner, appointment)).toEqual({ ok: false, error: { code: 'forbidden' } });
  const appointmentRecorder = {
    ...planner, principal: { ...planner.principal, permissions: ['talent.succession.appointment.record'] },
  };
  expect(await talent.recordSuccessionEvidence(appointmentRecorder, appointment)).toEqual({ ok: true, value: true });
});

When('an authorized administrator reviews succession records', async ({ talentScenario }) => {
  const fixture = successionAccounts.get(talentScenario);
  if (!fixture) throw new Error('Expected succession coverage setup');
  const { talent, planner } = fixture;
  expect(await talent.reviewSuccessionCoverage(planner, {})).toEqual({ ok: false, error: { code: 'forbidden' } });
  const reviewer = {
    ...planner, principal: { ...planner.principal, permissions: ['talent.succession.coverage.read'] },
  };
  expect(await talent.reviewSuccessionCoverage({
    ...reviewer, organizationId: randomUUID() as typeof reviewer.organizationId,
  }, {})).toEqual({ ok: true, value: [] });
  successionReviews.set(talentScenario, await talent.reviewSuccessionCoverage(reviewer, {}));
});

Then('the administrator can distinguish recorded readiness assessments from confirmed appointments', async ({ talentScenario }) => {
  const { assessed, appointed, vacant } = talentScenario.successionRoles;
  expect(successionReviews.get(talentScenario)).toEqual({
    ok: true, value: [
      { ...vacant, readinessAssessments: [], confirmedAppointments: [] },
      { ...assessed, readinessAssessments: [talentScenario.readinessReference], confirmedAppointments: [] },
      { ...appointed, readinessAssessments: [], confirmedAppointments: [talentScenario.appointmentReference] },
    ],
  });
});
