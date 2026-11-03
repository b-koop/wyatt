import { expect } from '@playwright/test';
import { Given, When, Then } from '../../support/fixtures';

Given('a schedule has been reviewed for its effective dates, including assigned workers', async ({ timekeepingScenario }) => {
  await timekeepingScenario.setUpAdministratorWithReviewedSchedule();
});

When('an administrator publishes the schedule', async ({ timekeepingScenario }) => {
  await timekeepingScenario.publishReviewedSchedule();
});

Then('affected workers can access the published shifts with their effective dates', async ({ timekeepingScenario }) => {
  await timekeepingScenario.reviewPublishedScheduleAsAffectedEmployee();
  expect(timekeepingScenario.publicationResult).toMatchObject({
    ok: true,
    value: { publishedShiftCount: 1 },
  });
  expect(timekeepingScenario.reviewedSchedule).toMatchObject({
    ok: true,
    value: { shifts: [{ ...timekeepingScenario.assignedShift }] },
  });
});
