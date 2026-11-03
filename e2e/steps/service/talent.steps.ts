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
