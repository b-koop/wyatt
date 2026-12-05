import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

type Recovery = Awaited<ReturnType<WorkforceScenario['prepareJoinerAccess']>> & {
  requester: ExecutionContext;
  administrator: ExecutionContext;
  startsAt: Date;
  retryId: string;
  denialId: string;
};
const recoveries = new WeakMap<object, Recovery>();
const retryEntitlement = 'Workplace handbook read access';

function operator(context: ExecutionContext, permission: string): ExecutionContext {
  return { ...context, principal: { ...context.principal, id: randomUUID() as ExecutionContext['principal']['id'], permissions: [permission] } };
}

function recoveryFor(scenario: object) {
  const recovery = recoveries.get(scenario);
  if (!recovery) throw new Error('Expected recorded provisioning failures');
  return recovery;
}

Given('an approved access request could not be provisioned', async ({ workforceScenario }) => {
  const { access, joiner } = await workforceScenario.prepareJoinerAccess();
  const requester = operator(joiner, 'access.joiner_access.request');
  const administrator = operator(joiner, 'access.joiner_access.provision');
  const approver = operator(joiner, 'access.joiner_access.approve');
  const startsAt = new Date(joiner.now.getTime() + 86_400_000);
  expect(await access.authorizeJoinerStart(operator(joiner, 'access.joiner_start.authorize'), {
    joinerPrincipalId: joiner.principal.id, startsAt,
  })).toEqual({ ok: true, value: true });
  const retry = await access.requestJoinerAccess(requester, { joinerPrincipalId: joiner.principal.id, entitlement: retryEntitlement });
  const deny = await access.requestJoinerAccess(requester, { joinerPrincipalId: joiner.principal.id, entitlement: 'Workplace handbook edit access' });
  if (!retry.ok || !deny.ok) throw new Error('Expected requests to provision after the start');
  for (const requestId of [retry.value, deny.value]) {
    expect(await access.approveJoinerAccess(approver, { requestId })).toEqual({ ok: true, value: true });
    expect(await access.provisionJoinerAccess(administrator, { requestId })).toEqual({ ok: true, value: 'start_not_reached' });
  }
  recoveries.set(workforceScenario, { access, joiner, requester, administrator, startsAt, retryId: retry.value, denialId: deny.value });
});

When('the administrator reviews the failure', async ({ workforceScenario }) => {
  const { access, administrator, requester, retryId, denialId } = recoveryFor(workforceScenario);
  const entry = { requestId: retryId, action: 'review' } as const;
  expect(await access.reviewJoinerProvisioningFailure(requester, entry)).toEqual({ ok: false, error: { code: 'forbidden' } });
  for (const requestId of [retryId, denialId]) {
    expect(await access.reviewJoinerProvisioningFailure(administrator, { ...entry, requestId })).toEqual({ ok: true, value: true });
  }
});

Then('the request remains visibly unresolved until access is confirmed or denied', async ({ workforceScenario }) => {
  const { access, joiner, requester, administrator, startsAt, retryId, denialId } = recoveryFor(workforceScenario);
  expect(await access.listOwnJoinerEntitlements(joiner, {})).toEqual({ ok: true, value: [] });
  for (const requestId of [retryId, denialId]) {
    expect(await access.getOwnJoinerAccessRequest(requester, { requestId })).toMatchObject({
      ok: true, value: { status: 'start_not_reached' },
    });
  }
  const reason = 'Edit access is no longer required for the role.';
  expect(await access.reviewJoinerProvisioningFailure(operator(joiner, 'access.joiner_access.provision'), {
    requestId: denialId, action: 'deny', reason,
  })).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await access.reviewJoinerProvisioningFailure(administrator, { requestId: denialId, action: 'deny', reason }))
    .toEqual({ ok: true, value: true });
  expect(await access.provisionJoinerAccess({ ...administrator, now: startsAt }, { requestId: denialId }))
    .toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await access.provisionJoinerAccess({ ...administrator, now: startsAt }, { requestId: retryId }))
    .toEqual({ ok: true, value: 'provisioned' });
  expect(await access.listOwnJoinerEntitlements({ ...joiner, now: startsAt }, {})).toEqual({ ok: true, value: [retryEntitlement] });
});

Then('the requester can see the status', async ({ workforceScenario }) => {
  const { access, requester, retryId, denialId, startsAt } = recoveryFor(workforceScenario);
  expect(await access.getOwnJoinerAccessRequest({ ...requester, now: startsAt }, { requestId: retryId })).toMatchObject({
    ok: true, value: { status: 'provisioned' },
  });
  expect(await access.getOwnJoinerAccessRequest(requester, { requestId: denialId })).toMatchObject({
    ok: true, value: { status: 'denied', denialReason: 'Edit access is no longer required for the role.' },
  });
});

Then('the requester can see the responsible owner', async ({ workforceScenario }) => {
  const { access, requester, administrator, denialId } = recoveryFor(workforceScenario);
  expect(await access.getOwnJoinerAccessRequest(requester, { requestId: denialId })).toMatchObject({
    ok: true, value: { recoveryOwnerPrincipalId: administrator.principal.id },
  });
});
