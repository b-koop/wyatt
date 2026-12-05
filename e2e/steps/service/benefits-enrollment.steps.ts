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

Given('an eligible employee has the required information for an open enrollment event', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  const published = await workforceScenario.publishOwnEmployeeEnrollment(true, false, true);
  if (!published.ok) throw new Error('Expected a published employee enrollment offer');
  workforceScenario.employeeEnrollmentId = published.value;
  expect(await workforceScenario.readOwnEmployeeEnrollment()).toMatchObject({
    ok: true,
    value: { electionTerms: { effectiveOn: workforceScenario.employeeElectionEffectiveOn, confirmationRequired: true } },
  });
});

When('the employee submits a complete election before the stated deadline', async ({ workforceScenario }) => {
  expect(await workforceScenario.submitOwnEmployeeEnrollmentElection('')).toEqual({ ok: false, error: { code: 'invalid_input' } });
  expect(await workforceScenario.submitOwnEmployeeEnrollmentElection('unlisted')).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.submitOwnEmployeeEnrollmentElection('individual', undefined, true)).toEqual({
    ok: false, error: { code: 'conflict' },
  });
  const election = await workforceScenario.submitOwnEmployeeEnrollmentElection('individual');
  if (!election.ok) throw new Error('Expected an election receipt');
  workforceScenario.employeeElectionId = election.value.electionId;
  expect(await workforceScenario.submitOwnEmployeeEnrollmentElection('waive')).toEqual({ ok: false, error: { code: 'conflict' } });
});

Then('the employee receives a record showing the election with its effective date', async ({ workforceScenario }) => {
  expect(await workforceScenario.readOwnEmployeeEnrollmentElection()).toEqual({
    ok: true,
    value: {
      enrollmentId: workforceScenario.employeeEnrollmentId, electionId: workforceScenario.employeeElectionId,
      optionCode: 'individual', effectiveOn: workforceScenario.employeeElectionEffectiveOn,
      status: 'pending_confirmation', submittedAt: expect.any(Date),
    },
  });
  expect(await workforceScenario.readOwnEmployeeEnrollmentElection(false)).toEqual({ ok: false, error: { code: 'not_found' } });
});

Then("any confirmation or final approval requirement follows the plan's stated process", async ({ workforceScenario }) => {
  const second = await workforceScenario.publishOwnEmployeeEnrollment(true, false, false);
  if (!second.ok) throw new Error('Expected an offer with no confirmation requirement');
  expect(await workforceScenario.submitOwnEmployeeEnrollmentElection('waive', second.value)).toMatchObject({
    ok: true, value: { enrollmentId: second.value, optionCode: 'waive', status: 'recorded' },
  });
  expect(await workforceScenario.readOwnEmployeeEnrollmentElection()).toMatchObject({
    ok: true, value: { status: 'pending_confirmation' },
  });
});
