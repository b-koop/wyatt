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
  expect(await workforceScenario.submitOwnEmployeeEnrollmentElection('individual', undefined, 15)).toEqual({
    ok: false, error: { code: 'conflict', details: {
      reason: 'deadline_passed', electionDeadline: workforceScenario.enrollmentTerms.electionDeadline, availability: 'unavailable',
    } },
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

Given("the plan's stated election deadline has passed", async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  const closed = await workforceScenario.publishOwnEmployeeEnrollment(true, false, false, 'closed');
  const exception = await workforceScenario.publishOwnEmployeeEnrollment(true, false, true, 'exception_review');
  if (!closed.ok || !exception.ok) throw new Error('Expected enrollment offers with both late election policies');
  workforceScenario.employeeEnrollmentId = closed.value;
  workforceScenario.lateExceptionEnrollmentId = exception.value;

  const existing = await workforceScenario.submitOwnEmployeeEnrollmentElection('individual', closed.value, 14);
  if (!existing.ok) throw new Error('Expected an election on the stated deadline');
  workforceScenario.employeeElectionId = existing.value.electionId;
});

When('the employee attempts to submit or change an election', async ({ workforceScenario }) => {
  expect(await workforceScenario.submitOwnEmployeeEnrollmentElection('waive', undefined, 15)).toMatchObject({
    ok: false, error: { code: 'conflict', details: { reason: 'deadline_passed' } },
  });
  expect(await workforceScenario.submitOwnEmployeeEnrollmentElection('waive', workforceScenario.lateExceptionEnrollmentId, 15)).toMatchObject({
    ok: false, error: { code: 'conflict', details: { reason: 'deadline_passed' } },
  });
});

Then('the employee is told whether the election is unavailable or requires an authorized exception review', async ({ workforceScenario }) => {
  const electionDeadline = workforceScenario.enrollmentTerms.electionDeadline;
  expect(await workforceScenario.submitOwnEmployeeEnrollmentElection('waive', undefined, 15)).toEqual({
    ok: false, error: { code: 'conflict', details: {
      reason: 'deadline_passed', electionDeadline, availability: 'unavailable',
    } },
  });
  expect(await workforceScenario.submitOwnEmployeeEnrollmentElection('waive', workforceScenario.lateExceptionEnrollmentId, 15)).toEqual({
    ok: false, error: { code: 'conflict', details: {
      reason: 'deadline_passed', electionDeadline, availability: 'authorized_exception_review_required',
      nextAction: 'contact_plan_administrator',
    } },
  });
  expect(await workforceScenario.submitOwnEmployeeEnrollmentElection('waive', workforceScenario.lateExceptionEnrollmentId, 15, false)).toEqual({
    ok: false, error: { code: 'conflict' },
  });
  expect(await workforceScenario.readOwnEmployeeEnrollmentElection(true, 15)).toMatchObject({
    ok: true, value: { optionCode: 'individual', status: 'recorded' },
  });
});

Given('an employee experiences a life event that may permit a plan election change', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  const published = await workforceScenario.publishOwnEmployeeEnrollment(true, false, true, undefined, workforceScenario.enrollmentLifeEventRules);
  if (!published.ok) throw new Error('Expected an enrollment offer with a life event policy');
  workforceScenario.employeeEnrollmentId = published.value;
});

When('the employee reports the event with its date', async ({ workforceScenario }) => {
  expect(await workforceScenario.reportOwnEnrollmentLifeEvent('marriage', undefined, false)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.reportOwnEnrollmentLifeEvent('unlisted-event')).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await workforceScenario.reportOwnEnrollmentLifeEvent('marriage', '2026-02-30')).toEqual({ ok: false, error: { code: 'invalid_input' } });
  const result = await workforceScenario.reportOwnEnrollmentLifeEvent('marriage');
  if (!result.ok) throw new Error('Expected a life event report');
  workforceScenario.enrollmentLifeEventReportId = result.value.reportId;
  expect(await workforceScenario.reportOwnEnrollmentLifeEvent('marriage')).toEqual({ ok: false, error: { code: 'conflict' } });
});

Then('the employee receives the reporting deadline with applicable evidence requirements', async ({ workforceScenario }) => {
  const occurredOn = workforceScenario.enrollmentLifeEventDate;
  const rule = workforceScenario.enrollmentLifeEventRules[0];
  const deadline = new Date(occurredOn);
  deadline.setUTCDate(deadline.getUTCDate() + rule.reportingWindowDays);
  expect(await workforceScenario.readOwnEnrollmentLifeEvent()).toEqual({
    ok: true,
    value: {
      reportId: workforceScenario.enrollmentLifeEventReportId, enrollmentId: workforceScenario.employeeEnrollmentId,
      eventCode: rule.eventCode, occurredOn, reportingDeadline: deadline.toISOString().slice(0, 10),
      evidenceRequirements: rule.evidenceRequirements,
      status: 'pending_eligibility_review', reviewBasis: 'plan_and_applicable_law',
    },
  });
  expect(await workforceScenario.readOwnEnrollmentLifeEvent(false)).toEqual({ ok: false, error: { code: 'not_found' } });
});

Then('the plan plus applicable law determine whether the event permits a change', async ({ workforceScenario }) => {
  expect(await workforceScenario.readOwnEnrollmentLifeEvent()).toMatchObject({
    ok: true, value: { status: 'pending_eligibility_review', reviewBasis: 'plan_and_applicable_law' },
  });
  expect(await workforceScenario.submitOwnEmployeeEnrollmentElection('individual', undefined, 15)).toMatchObject({
    ok: false, error: { details: { reason: 'deadline_passed' } },
  });
});
