import { expect } from '@playwright/test';
import { Given, When, Then } from '../../support/fixtures';

const description = 'I want to raise a formal grievance about changes to my agreed working hours.';
const evidence = 'The rota sent on Monday shows the change.';
const submitted = new WeakMap<object, { withEvidence: string; withoutEvidence: string }>();

Given('an employee wants to make a formal grievance', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  expect(await workforceScenario.designateEmployeeConcernContact()).toEqual({ ok: true, value: true });
});

When('the employee sends a description of the issue with any available evidence', async ({ workforceScenario }) => {
  const withEvidence = await workforceScenario.submitEmployeeGrievance(description, evidence);
  const withoutEvidence = await workforceScenario.submitEmployeeGrievance(description);
  if (!withEvidence.ok || !withoutEvidence.ok) {
    throw new Error('Expected both formal grievances to be accepted');
  }
  submitted.set(workforceScenario, { withEvidence: withEvidence.value, withoutEvidence: withoutEvidence.value });
});

Then('the grievance is available for assessment', async ({ workforceScenario }) => {
  const ids = submitted.get(workforceScenario);
  if (!ids) throw new Error('Expected the submitted grievances');
  expect(await workforceScenario.readEmployeeGrievance(ids.withEvidence)).toEqual({
    ok: true, value: { description, evidence, status: 'awaiting_assessment' },
  });
  expect(await workforceScenario.readEmployeeGrievance(ids.withEvidence, 'contact', false)).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  for (const viewer of ['manager', 'other_organization'] as const) {
    expect(await workforceScenario.readEmployeeGrievance(ids.withEvidence, viewer)).toEqual({
      ok: false, error: { code: 'not_found' },
    });
  }
});

Then('missing evidence does not silently change the grievance into a resolved case', async ({ workforceScenario }) => {
  const ids = submitted.get(workforceScenario);
  if (!ids) throw new Error('Expected the submitted grievances');
  expect(await workforceScenario.readEmployeeGrievance(ids.withoutEvidence)).toEqual({
    ok: true, value: { description, evidence: null, status: 'awaiting_assessment' },
  });
});
