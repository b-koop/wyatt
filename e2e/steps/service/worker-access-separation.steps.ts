import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

type Separation = Awaited<ReturnType<WorkforceScenario['prepareJoinerAccess']>> & {
  administrator: ExecutionContext;
  effectiveAt: Date;
  requestId: string;
};
const cases = new WeakMap<object, Separation>();
const delayReason = 'The identity provider has not confirmed credential removal.';
const entitlement = 'Workplace handbook read access';

function operator(context: ExecutionContext, permission: string): ExecutionContext {
  return { ...context, principal: { ...context.principal, id: randomUUID() as ExecutionContext['principal']['id'], permissions: [permission] } };
}

function separationFor(scenario: object) {
  const separation = cases.get(scenario);
  if (!separation) throw new Error('Expected a recorded separation');
  return separation;
}

Given('an employee or contractor separation is effective', async ({ workforceScenario }) => {
  const { access, joiner } = await workforceScenario.prepareJoinerAccess();
  expect(await access.authorizeJoinerStart(operator(joiner, 'access.joiner_start.authorize'), {
    joinerPrincipalId: joiner.principal.id, startsAt: joiner.now,
  })).toEqual({ ok: true, value: true });
  const request = await access.requestJoinerAccess(operator(joiner, 'access.joiner_access.request'), {
    joinerPrincipalId: joiner.principal.id, entitlement,
  });
  if (!request.ok) throw new Error('Expected an existing access request');
  expect(await access.approveJoinerAccess(operator(joiner, 'access.joiner_access.approve'), { requestId: request.value }))
    .toEqual({ ok: true, value: true });
  expect(await access.provisionJoinerAccess(operator(joiner, 'access.joiner_access.provision'), { requestId: request.value }))
    .toEqual({ ok: true, value: 'provisioned' });
  const effectiveAt = new Date(joiner.now.getTime() + 1000);
  expect(await access.recordWorkerAccessSeparation(operator(joiner, 'access.worker_separation.record'), {
    workerPrincipalId: joiner.principal.id, effectiveAt,
  })).toEqual({ ok: true, value: true });
  expect(await access.listOwnJoinerEntitlements(joiner, {})).toEqual({ ok: true, value: [entitlement] });
  expect(await access.listOwnJoinerEntitlements({ ...joiner, now: effectiveAt }, {})).toEqual({ ok: true, value: [] });
  cases.set(workforceScenario, { access, joiner, effectiveAt, administrator: operator(joiner, 'access.worker_separation.process'), requestId: request.value });
});

When('the administrator receives the separation event', async ({ workforceScenario }) => {
  const { access, joiner, administrator, effectiveAt, requestId } = separationFor(workforceScenario);
  const input = { workerPrincipalId: joiner.principal.id, credentials: 'delayed', reason: delayReason } as const;
  expect(await access.processWorkerAccessSeparation(administrator, input)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await access.processWorkerAccessSeparation({ ...joiner, now: effectiveAt }, input)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await access.processWorkerAccessSeparation({ ...administrator, now: effectiveAt }, input)).toEqual({ ok: true, value: true });
  expect(await access.provisionJoinerAccess({ ...operator(joiner, 'access.joiner_access.provision'), now: effectiveAt }, { requestId }))
    .toEqual({ ok: false, error: { code: 'conflict' } });
});

Then('the account removal status is recorded', async ({ workforceScenario }) => {
  const { access, joiner, administrator, effectiveAt } = separationFor(workforceScenario);
  const input = { workerPrincipalId: joiner.principal.id };
  expect(await access.getWorkerAccessRemoval({ ...administrator, now: effectiveAt }, input)).toMatchObject({
    ok: true, value: { accountStatus: 'disabled_in_access_service' },
  });
  expect(await access.getWorkerAccessRemoval({
    ...administrator, now: effectiveAt, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, input)).toEqual({ ok: false, error: { code: 'not_found' } });
});

Then('the credential removal status is recorded', async ({ workforceScenario }) => {
  const { access, joiner, administrator, effectiveAt } = separationFor(workforceScenario);
  expect(await access.getWorkerAccessRemoval({ ...administrator, now: effectiveAt }, { workerPrincipalId: joiner.principal.id }))
    .toMatchObject({ ok: true, value: { credentialRemoval: { status: 'delayed' } } });
});

Then('delayed removal is visible with its owner', async ({ workforceScenario }) => {
  const { access, joiner, administrator, effectiveAt } = separationFor(workforceScenario);
  expect(await access.getWorkerAccessRemoval({ ...administrator, now: effectiveAt }, { workerPrincipalId: joiner.principal.id }))
    .toMatchObject({ ok: true, value: { credentialRemoval: { responsiblePrincipalId: administrator.principal.id } } });
});

Then('the reason for delayed removal is visible', async ({ workforceScenario }) => {
  const { access, joiner, administrator, effectiveAt } = separationFor(workforceScenario);
  const input = { workerPrincipalId: joiner.principal.id };
  expect(await access.getWorkerAccessRemoval({ ...administrator, now: effectiveAt }, input)).toMatchObject({
    ok: true, value: { credentialRemoval: { reason: delayReason } },
  });
  const later = new Date(effectiveAt.getTime() + 1000);
  const completion = { ...input, credentials: 'removed', confirmationReference: 'Identity provider confirmation 12' } as const;
  expect(await access.processWorkerAccessSeparation({ ...operator(joiner, 'access.worker_separation.process'), now: later }, completion))
    .toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await access.processWorkerAccessSeparation({ ...administrator, now: later }, completion)).toEqual({ ok: true, value: true });
  expect(await access.getWorkerAccessRemoval({ ...administrator, now: later }, input)).toMatchObject({
    ok: true, value: { credentialRemoval: { status: 'removed', confirmationReference: completion.confirmationReference } },
  });
});
