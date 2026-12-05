import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const configure = 'onboarding.trigger.configure';
const manage = 'onboarding.trigger.oversight.manage';
const forbidden = { ok: false, error: { code: 'forbidden' } };
const notFound = { ok: false, error: { code: 'not_found' } };
const workerUpdate = { field: 'role', previousValue: 'Analyst', currentValue: 'Coordinator' };
type Fixture = Awaited<ReturnType<WorkforceScenario['prepareEmployeeOnboardingAccounts']>>;
const workflows = new WeakMap<WorkforceScenario, {
  onboarding: Fixture['onboarding']; owner: ExecutionContext; reviewer: ExecutionContext; conditionId: string;
}>();

function workflowFor(scenario: WorkforceScenario) {
  const workflow = workflows.get(scenario);
  if (!workflow) throw new Error('Expected a configured onboarding condition');
  return workflow;
}

Given("an onboarding workflow depends on an administrator's access or role", async ({ workforceScenario }) => {
  const { onboarding, administrator } = await workforceScenario.prepareEmployeeOnboardingAccounts();
  const owner = { ...administrator, principal: { ...administrator.principal, permissions: [configure] } };
  const reviewer = {
    ...administrator, principal: { ...administrator.principal, id: randomUUID() as ExecutionContext['principal']['id'], permissions: [manage, configure] },
  };
  const configured = await onboarding.configureOnboardingTrigger(owner, { workerField: 'role' });
  if (!configured.ok) throw new Error('Expected an onboarding condition');
  const conditionId = configured.value;
  expect(await onboarding.getOnboardingTriggerOversight(reviewer, { conditionId }))
    .toEqual({ ok: true, value: { ownerPrincipalId: owner.principal.id, status: 'active' } });
  workflows.set(workforceScenario, { onboarding, owner, reviewer, conditionId });
});

When('that administrator loses the required access', async ({ workforceScenario }) => {
  const { onboarding, owner, reviewer, conditionId } = workflowFor(workforceScenario);
  const formerOwner = { ...owner, principal: { ...owner.principal, permissions: [] } };
  expect(await onboarding.evaluateOnboardingTrigger(formerOwner, { conditionId, ...workerUpdate })).toEqual(forbidden);
  const suspension = { conditionId, expectedOwnerPrincipalId: owner.principal.id };
  expect(await onboarding.suspendOnboardingTriggerOversight(formerOwner, suspension)).toEqual(forbidden);
  expect(await onboarding.suspendOnboardingTriggerOversight(reviewer, suspension))
    .toEqual({ ok: true, value: { ownerPrincipalId: owner.principal.id, status: 'suspended' } });
  expect(await onboarding.evaluateOnboardingTrigger(owner, { conditionId, ...workerUpdate })).toEqual(notFound);
});

Then('an authorized owner can identify whether the workflow remains active or how to restore oversight', async ({ workforceScenario }) => {
  const { onboarding, owner, reviewer, conditionId } = workflowFor(workforceScenario);
  const input = { conditionId };
  expect(await onboarding.getOnboardingTriggerOversight(reviewer, input))
    .toEqual({ ok: true, value: { ownerPrincipalId: owner.principal.id, status: 'suspended' } });
  expect(await onboarding.getOnboardingTriggerOversight({
    ...reviewer, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, input)).toEqual(notFound);
  expect(await onboarding.restoreOnboardingTriggerOversight({
    ...reviewer, principal: { ...reviewer.principal, permissions: [manage] },
  }, input)).toEqual(forbidden);
  const restored = { ok: true, value: { ownerPrincipalId: reviewer.principal.id, status: 'active' } };
  expect(await onboarding.restoreOnboardingTriggerOversight(reviewer, input)).toEqual(restored);
  expect(await onboarding.getOnboardingTriggerOversight(reviewer, input)).toEqual(restored);
  expect(await onboarding.evaluateOnboardingTrigger(reviewer, { conditionId, ...workerUpdate }))
    .toEqual({ ok: true, value: { workerField: 'role', matched: true } });
  expect(await onboarding.evaluateOnboardingTrigger(owner, { conditionId, ...workerUpdate })).toEqual(notFound);
  expect(await onboarding.suspendOnboardingTriggerOversight(reviewer, { conditionId, expectedOwnerPrincipalId: owner.principal.id }))
    .toEqual({ ok: false, error: { code: 'conflict' } });
});
