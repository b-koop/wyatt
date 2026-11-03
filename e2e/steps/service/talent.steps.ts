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
