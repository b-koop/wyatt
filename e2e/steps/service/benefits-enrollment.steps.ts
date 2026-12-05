import { expect } from '@playwright/test';
import { Given, When, Then } from '../../support/fixtures';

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
