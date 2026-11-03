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
