import { expect } from '@playwright/test';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const accessReview = {
  requestReference: 'ACCESS-CONFLICT-01',
  businessArea: 'Workplace access',
  description: 'Review missing access to the assigned project workspace',
  supportingInformation: 'The employee needs the project workspace to submit an assigned delivery update',
};
const reviewOwner = 'Workplace access review team';
const employees = new WeakMap<WorkforceScenario, Awaited<ReturnType<WorkforceScenario['prepareJoinerAccess']>>>();

async function verifyAccessUnavailable(scenario: WorkforceScenario) {
  const employee = employees.get(scenario);
  if (!employee) throw new Error('Expected a linked employee account');
  expect(await employee.access.listOwnJoinerEntitlements(employee.joiner, {})).toEqual({ ok: true, value: [] });
}

Given('an employee cannot perform an assigned task because access is unavailable', async ({ workforceScenario }) => {
  employees.set(workforceScenario, await workforceScenario.prepareJoinerAccess());
  await workforceScenario.configureBusinessRequestRoute(accessReview.businessArea, reviewOwner);
  await workforceScenario.configureBusinessRequestApproval();
  await verifyAccessUnavailable(workforceScenario);
});

When('the employee reports the access conflict', async ({ workforceScenario }) => {
  const receipt = await workforceScenario.submitBusinessRequest(accessReview);
  if (!receipt.ok) throw new Error('Expected a submitted access conflict');
  await workforceScenario.requestBusinessRequestApproval(receipt.value);
});

Then('the request is routed for review without granting unapproved access', async ({ workforceScenario }) => {
  expect(await workforceScenario.readBusinessRequest()).toMatchObject({
    ok: true, value: { ...accessReview, nextStepOwner: reviewOwner },
  });
  await verifyAccessUnavailable(workforceScenario);
});

Then('the employee can see the review status', async ({ workforceScenario }) => {
  expect(await workforceScenario.readBusinessRequest()).toMatchObject({
    ok: true, value: { status: 'awaiting_decision' },
  });
  expect(await workforceScenario.readBusinessRequest(false)).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.requestBusinessInformation(true, 'Which project workspace is required for the delivery update?')).toEqual({ ok: true, value: true });
  expect(await workforceScenario.readBusinessRequest()).toMatchObject({
    ok: true, value: { status: 'awaiting_decision', moreInformationNeeded: true },
  });
  await verifyAccessUnavailable(workforceScenario);
});
