import { expect } from '@playwright/test';
import { Given, When, Then } from '../../support/fixtures';

Given('an employee is expected to record worked time', async ({ timekeepingScenario }) => {
  await timekeepingScenario.setUpEmployee();
});

When('the employee records a shift with start time, end time, any unpaid break', async ({ timekeepingScenario }) => {
  await timekeepingScenario.recordWorkedShift();
});

Then('the employee can review the entry, including its current status', async ({ timekeepingScenario }) => {
  expect(timekeepingScenario.recordedShift).toMatchObject({
    ok: true,
    value: {
      ...timekeepingScenario.shift,
      status: 'submitted',
    },
  });
});
