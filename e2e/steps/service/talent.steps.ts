import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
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

const handoffs = new WeakMap<WorkforceScenario, {
  talent: Awaited<ReturnType<WorkforceScenario['preparePerformanceHandoffAccounts']>>['talent'];
  incoming: ExecutionContext;
  workerPrincipalId: string;
  objective: { id: string; objective: string; successMeasure: string; reviewDate: string; recordedAt: Date };
  expectedFeedback: { objectiveId: string; feedback: string; feedbackDate: string; authorPrincipalId: string; recordedAt: Date };
}>();
const handoffReviews = new WeakMap<WorkforceScenario, Awaited<ReturnType<NonNullable<ReturnType<typeof handoffs.get>>['talent']['reviewPerformanceHandoff']>>>();

function performanceHandoff(scenario: WorkforceScenario) {
  const handoff = handoffs.get(scenario);
  if (!handoff) throw new Error('Expected a linked employee and a recorded reporting change');
  return handoff;
}

Given("a worker's reporting manager changes before the review is complete", async ({ workforceScenario }) => {
  const { talent, workforce, administrator, employee, profileId } = await workforceScenario.preparePerformanceHandoffAccounts();
  const permissions = ['talent.performance.feedback.record', 'talent.performance.handoff.read'];
  const previousManager = {
    ...employee, principal: {
      ...employee.principal, id: workforceScenario.employeeProfileDetails.managerId as ExecutionContext['principal']['id'], permissions,
    },
  };
  const incomingId = randomUUID() as ExecutionContext['principal']['id'];
  const incomingBeforeChange = { ...previousManager, principal: { ...previousManager.principal, id: incomingId } };
  const effectiveDate = new Date(employee.now.getTime() + 2 * 86_400_000).toISOString().slice(0, 10);
  const incoming = { ...incomingBeforeChange, now: new Date(effectiveDate) };
  const workerPrincipalId = employee.principal.id;
  const objective = await talent.recordOwnPerformanceObjective({
    ...employee, principal: { ...employee.principal, permissions: ['talent.objective.record.own'] },
  }, {
    objective: 'Improve shift handoffs',
    successMeasure: 'Confirm ten complete handoffs',
    reviewDate: effectiveDate,
  });
  if (!objective.ok) throw new Error('Expected a recorded worker objective');

  const feedback = {
    workerPrincipalId, objectiveId: objective.value.id,
    feedback: 'Reviewed the handoff checklist with the worker.',
    feedbackDate: employee.now.toISOString().slice(0, 10),
  };
  expect(await talent.recordPerformanceFeedback(previousManager, feedback)).toEqual({ ok: true, value: true });
  const scheduler = {
    ...administrator, principal: { ...administrator.principal, permissions: ['workforce.employee_profile.future_assignment.schedule'] },
  };
  expect(await workforce.scheduleFutureEmployeeAssignment(scheduler, {
    profileId, managerId: incomingId, effectiveDate, workLocation: workforceScenario.employeeProfileDetails.workLocation,
  })).toMatchObject({ ok: true });
  const forbidden = { ok: false, error: { code: 'forbidden' } };
  expect(await talent.reviewPerformanceHandoff(incomingBeforeChange, { workerPrincipalId })).toEqual(forbidden);
  expect(await talent.reviewPerformanceHandoff({ ...previousManager, now: incoming.now }, { workerPrincipalId })).toEqual(forbidden);
  expect(await talent.recordPerformanceFeedback({ ...previousManager, now: incoming.now }, feedback)).toEqual(forbidden);

  handoffs.set(workforceScenario, {
    talent, incoming, workerPrincipalId, objective: objective.value,
    expectedFeedback: {
      objectiveId: feedback.objectiveId, feedback: feedback.feedback, feedbackDate: feedback.feedbackDate,
      authorPrincipalId: previousManager.principal.id, recordedAt: previousManager.now,
    },
  });
});

When("the new manager reviews the worker's objectives, along with prior feedback", async ({ workforceScenario }) => {
  const { talent, incoming, workerPrincipalId } = performanceHandoff(workforceScenario);
  const request = { workerPrincipalId };
  const forbidden = { ok: false, error: { code: 'forbidden' } };
  expect(await talent.reviewPerformanceHandoff({
    ...incoming, principal: { ...incoming.principal, permissions: [] },
  }, request)).toEqual(forbidden);
  expect(await talent.reviewPerformanceHandoff({
    ...incoming, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, request)).toEqual(forbidden);
  handoffReviews.set(workforceScenario, await talent.reviewPerformanceHandoff(incoming, request));
});

Then("the worker's review remains available. The review shows its authors, with dates", async ({ workforceScenario }) => {
  const { workerPrincipalId, objective, expectedFeedback } = performanceHandoff(workforceScenario);
  expect(handoffReviews.get(workforceScenario)).toEqual({
    ok: true, value: {
      objectives: [{
        id: objective.id, objective: objective.objective, successMeasure: objective.successMeasure,
        reviewDate: objective.reviewDate, authorPrincipalId: workerPrincipalId, recordedAt: objective.recordedAt,
      }],
      feedback: [expectedFeedback],
    },
  });
});

type PerformanceAccounts = Awaited<ReturnType<WorkforceScenario['preparePerformanceHandoffAccounts']>>;
type MissedObjectiveInput = Parameters<PerformanceAccounts['talent']['recordMissedObjectiveDeadline']>[1];
const missedObjectives = new WeakMap<WorkforceScenario, {
  talent: PerformanceAccounts['talent'];
  manager: ExecutionContext;
  input: MissedObjectiveInput;
  deadline: string;
}>();

function missedObjective(scenario: WorkforceScenario) {
  const fixture = missedObjectives.get(scenario);
  if (!fixture) throw new Error('Expected a performance objective with a missed deadline');
  return fixture;
}

Given('a worker has not met an objective deadline', async ({ workforceScenario }) => {
  const { talent, employee } = await workforceScenario.preparePerformanceHandoffAccounts();
  const deadline = employee.now.toISOString().slice(0, 10);
  const objective = await talent.recordOwnPerformanceObjective({
    ...employee, principal: { ...employee.principal, permissions: ['talent.objective.record.own'] },
  }, {
    objective: 'Complete the scheduled handoff review',
    successMeasure: 'Record the agreed handoff improvements',
    reviewDate: deadline,
  });
  if (!objective.ok) throw new Error('Expected a recorded performance objective');
  const manager = {
    ...employee, principal: {
      ...employee.principal,
      id: workforceScenario.employeeProfileDetails.managerId as ExecutionContext['principal']['id'],
      permissions: ['talent.performance.feedback.record', 'talent.performance.handoff.read'],
    },
  };
  const input = {
    workerPrincipalId: employee.principal.id, objectiveId: objective.value.id,
    contextNote: 'The worker was temporarily reassigned to urgent coverage.',
    changedPriorities: 'Finish the coverage handoff before rescheduling the review.',
  };
  expect(await talent.recordMissedObjectiveDeadline(manager, input))
    .toEqual({ ok: false, error: { code: 'conflict' } });
  missedObjectives.set(workforceScenario, {
    talent, input, deadline, manager: { ...manager, now: new Date(manager.now.getTime() + 86_400_000) },
  });
});

When('the manager records the outcome', async ({ workforceScenario }) => {
  const { talent, manager, input, deadline } = missedObjective(workforceScenario);
  expect(await talent.recordMissedObjectiveDeadline({
    ...manager, principal: { ...manager.principal, id: randomUUID() as ExecutionContext['principal']['id'] },
  }, input)).toEqual({ ok: false, error: { code: 'forbidden' } });
  const recorded = await talent.recordMissedObjectiveDeadline(manager, input);
  expect(recorded).toEqual({
    ok: true, value: {
      ...input, deadline, status: 'missed_deadline', recordedBy: manager.principal.id, recordedAt: manager.now,
    },
  });
  expect(await talent.recordMissedObjectiveDeadline(manager, input)).toEqual(recorded);
  expect(await talent.recordMissedObjectiveDeadline(manager, { ...input, changedPriorities: 'Different priorities' }))
    .toEqual({ ok: false, error: { code: 'conflict' } });
});

Then('the record distinguishes the missed deadline from any documented context or changed priorities', async ({ workforceScenario }) => {
  const { talent, manager, input, deadline } = missedObjective(workforceScenario);
  const key = { workerPrincipalId: input.workerPrincipalId, objectiveId: input.objectiveId };
  expect(await talent.getMissedObjectiveDeadline(manager, key)).toEqual({
    ok: true, value: { ...input, deadline, status: 'missed_deadline', recordedBy: manager.principal.id, recordedAt: manager.now },
  });
  expect(await talent.reviewPerformanceHandoff(manager, { workerPrincipalId: input.workerPrincipalId })).toMatchObject({
    ok: true, value: { objectives: [{ id: input.objectiveId, reviewDate: deadline }] },
  });
});
