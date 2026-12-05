import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import { RECORD_EMPLOYEE_I9_REVIEW_PERMISSION } from '@wyatt/onboarding';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

type Fixture = Awaited<ReturnType<WorkforceScenario['prepareEmployeeOnboardingAccounts']>>;
const submissions = new WeakMap<WorkforceScenario, Fixture & {
  submissionReference: string;
  firstWorkDay: Date;
  employeeProfileId: string;
  recorder: ExecutionContext;
}>();
const notFound = { ok: false, error: { code: 'not_found' } };

function submissionFor(scenario: WorkforceScenario) {
  const fixture = submissions.get(scenario);
  if (!fixture) throw new Error('Expected linked Form I-9 onboarding accounts');
  return fixture;
}

Given("the employee has accepted an offer; the employer's United States process requires Form I-{int}", async ({ workforceScenario }, formNumber: number) => {
  expect(formNumber).toBe(9);
  const fixture = await workforceScenario.prepareEmployeeOnboardingAccounts();
  const { onboarding, employee, administrator } = fixture;
  const employeeProfileId = workforceScenario.employeeProfileId;
  if (!employeeProfileId) throw new Error('Expected a linked employee profile');
  const submissionReference = randomUUID();
  const firstWorkDay = new Date(employee.now);
  firstWorkDay.setUTCDate(firstWorkDay.getUTCDate() + 5);
  const recorder = {
    ...administrator,
    principal: { ...administrator.principal, permissions: [RECORD_EMPLOYEE_I9_REVIEW_PERMISSION] },
  };
  expect(await onboarding.submitOwnEmployeeI9SectionOne(employee, { submissionReference })).toEqual(notFound);
  expect(await onboarding.recordFormI9Review(recorder, {
    employeeProfileId, formI9Applies: true, firstWorkDate: firstWorkDay.toISOString().slice(0, 10),
    expectedLastWorkDate: null, section2Status: 'pending', section2CompletedAt: null,
  })).toEqual({ ok: true, value: { employeeProfileId } });
  submissions.set(workforceScenario, { ...fixture, firstWorkDay, employeeProfileId, recorder, submissionReference });
});

When('the employee completes the employee section by the first day of employment', async ({ workforceScenario }) => {
  const { onboarding, employee, administrator, firstWorkDay, submissionReference } = submissionFor(workforceScenario);
  const employeeAtStart = { ...employee, now: firstWorkDay };
  const input = { submissionReference };
  const elsewhere = { ...employeeAtStart, organizationId: randomUUID() as ExecutionContext['organizationId'] };
  expect(await onboarding.getOwnEmployeeI9SectionOne(employeeAtStart, {})).toEqual(notFound);
  expect(await onboarding.submitOwnEmployeeI9SectionOne({ ...administrator, now: firstWorkDay }, input)).toEqual(notFound);
  expect(await onboarding.submitOwnEmployeeI9SectionOne(elsewhere, input)).toEqual(notFound);
  const receipt = await onboarding.submitOwnEmployeeI9SectionOne(employeeAtStart, input);
  expect(receipt).toEqual({
    ok: true, value: { status: 'submitted', submittedAt: firstWorkDay, remainingStep: 'employer' },
  });
  const later = { ...employeeAtStart, now: new Date(firstWorkDay.getTime() + 60000) };
  expect(await onboarding.submitOwnEmployeeI9SectionOne(later, input)).toEqual(receipt);
  expect(await onboarding.submitOwnEmployeeI9SectionOne(later, { submissionReference: randomUUID() })).toEqual(notFound);
});

Then('the employee can see that the section was submitted; any remaining step belongs to the employer', async ({ workforceScenario }) => {
  const { onboarding, employee, administrator, firstWorkDay, recorder, employeeProfileId } = submissionFor(workforceScenario);
  const employeeAtStart = { ...employee, now: firstWorkDay };
  expect(await onboarding.getOwnEmployeeI9SectionOne(employeeAtStart, {})).toEqual({
    ok: true, value: { status: 'submitted', submittedAt: firstWorkDay, remainingStep: 'employer' },
  });
  expect(await onboarding.getOwnEmployeeI9SectionOne({ ...administrator, now: firstWorkDay }, {})).toEqual(notFound);
  const firstWorkDate = firstWorkDay.toISOString().slice(0, 10);
  expect(await onboarding.recordFormI9Review({ ...recorder, now: firstWorkDay }, {
    employeeProfileId, formI9Applies: true, firstWorkDate,
    expectedLastWorkDate: null, section2Status: 'complete', section2CompletedAt: firstWorkDate,
  })).toEqual({ ok: true, value: { employeeProfileId } });
  expect(await onboarding.getOwnEmployeeI9SectionOne(employeeAtStart, {})).toEqual({
    ok: true, value: { status: 'submitted', submittedAt: firstWorkDay, remainingStep: 'none' },
  });
});
