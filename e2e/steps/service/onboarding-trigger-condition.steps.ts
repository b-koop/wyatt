import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const workerField = 'start_date';
const forbidden = { ok: false, error: { code: 'forbidden' } };
type Fixture = Awaited<ReturnType<WorkforceScenario['prepareEmployeeOnboardingAccounts']>>;
const workflows = new WeakMap<WorkforceScenario, Fixture & { configurator: ExecutionContext; conditionId?: string }>();

function workflowFor(scenario: WorkforceScenario) {
  const workflow = workflows.get(scenario);
  if (!workflow) throw new Error('Expected an onboarding workflow configuration');
  return workflow;
}

Given('an onboarding workflow should respond to a specific worker information change', async ({ workforceScenario }) => {
  const fixture = await workforceScenario.prepareEmployeeOnboardingAccounts();
  const { administrator } = fixture;
  workflows.set(workforceScenario, { ...fixture, configurator: {
    ...administrator, principal: { ...administrator.principal, permissions: ['onboarding.trigger.configure'] },
  } });
});

When('an administrator configures the workflow condition', async ({ workforceScenario }) => {
  const workflow = workflowFor(workforceScenario);
  const { onboarding, configurator, employee } = workflow;
  expect(await onboarding.configureOnboardingTrigger(employee, { workerField })).toEqual(forbidden);
  const condition = await onboarding.configureOnboardingTrigger(configurator, { workerField });
  if (!condition.ok) throw new Error('Expected the configured worker field condition');
  workflow.conditionId = condition.value;
});

Then('unrelated worker updates do not meet that specific condition', async ({ workforceScenario }) => {
  const { onboarding, employee, configurator, conditionId } = workflowFor(workforceScenario);
  if (!conditionId) throw new Error('Expected the configured condition ID');
  const update = { conditionId, field: workerField, previousValue: '2027-01-11', currentValue: '2027-01-18' };
  expect(await onboarding.evaluateOnboardingTrigger(configurator, update)).toEqual({
    ok: true, value: { workerField, matched: true },
  });
  expect(await onboarding.evaluateOnboardingTrigger(configurator, { ...update, currentValue: update.previousValue }))
    .toEqual({ ok: true, value: { workerField, matched: false } });
  expect(await onboarding.evaluateOnboardingTrigger(configurator, {
    conditionId, field: 'work_location', previousValue: 'North site', currentValue: 'South site',
  })).toEqual({ ok: true, value: { workerField, matched: false } });
  expect(await onboarding.evaluateOnboardingTrigger(employee, update)).toEqual(forbidden);
  expect(await onboarding.evaluateOnboardingTrigger({
    ...configurator, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, update)).toEqual({ ok: false, error: { code: 'not_found' } });
});
