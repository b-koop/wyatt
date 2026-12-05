import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const obsolete = 'Former team workspace';
const retained = 'Workplace handbook';
const required = 'Current team workspace';
type ReviewFixture = Awaited<ReturnType<WorkforceScenario['prepareJoinerAccess']>> & {
  requester: ExecutionContext;
  changeId: string;
  obsoleteRequestId: string;
};
const reviews = new WeakMap<object, ReviewFixture>();

function operator(context: ExecutionContext, permission: string): ExecutionContext {
  return { ...context, principal: { ...context.principal, id: randomUUID() as ExecutionContext['principal']['id'], permissions: [permission] } };
}

function reviewFor(scenario: object) {
  const review = reviews.get(scenario);
  if (!review) throw new Error('Expected a recorded access review');
  return review;
}

Given("an access review finds permissions that do not match the worker's current duties", async ({ workforceScenario }) => {
  const { access, joiner } = await workforceScenario.prepareJoinerAccess();
  const requester = operator(joiner, 'access.joiner_access.request');
  const approver = operator(joiner, 'access.joiner_access.approve');
  const provisioner = operator(joiner, 'access.joiner_access.provision');
  expect(await access.authorizeJoinerStart(operator(joiner, 'access.joiner_start.authorize'), {
    joinerPrincipalId: joiner.principal.id, startsAt: joiner.now,
  })).toEqual({ ok: true, value: true });
  const obsoleteRequest = await access.requestJoinerAccess(requester, { joinerPrincipalId: joiner.principal.id, entitlement: obsolete });
  const retainedRequest = await access.requestJoinerAccess(requester, { joinerPrincipalId: joiner.principal.id, entitlement: retained });
  if (!obsoleteRequest.ok || !retainedRequest.ok) throw new Error('Expected existing entitlement requests');
  for (const requestId of [obsoleteRequest.value, retainedRequest.value]) {
    expect(await access.approveJoinerAccess(approver, { requestId })).toEqual({ ok: true, value: true });
    expect(await access.provisionJoinerAccess(provisioner, { requestId })).toEqual({ ok: true, value: 'provisioned' });
  }
  const approved = await access.recordApprovedMoverAccessChange(operator(joiner, 'access.mover_change.record_approval'), {
    workerPrincipalId: joiner.principal.id, approvalReference: 'Current-role review CR-6', authorizedEntitlements: [retained, required],
  });
  if (!approved.ok) throw new Error('Expected approved current-role entitlements');
  expect(await access.reconcileMoverAccess(operator(joiner, 'access.mover_change.reconcile'), { changeId: approved.value })).toMatchObject({
    ok: true, value: { pendingRemoval: [{ entitlement: obsolete }] },
  });
  reviews.set(workforceScenario, { access, joiner, requester, changeId: approved.value, obsoleteRequestId: obsoleteRequest.value });
});

When('the administrator records the review decision', async ({ workforceScenario }) => {
  const { access, joiner, changeId, requester } = reviewFor(workforceScenario);
  const administrator = operator(joiner, 'access.current_role.review_decide');
  expect(await access.recordCurrentRoleAccessDecision(requester, { changeId })).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await access.recordCurrentRoleAccessDecision({
    ...administrator, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, { changeId })).toEqual({ ok: false, error: { code: 'conflict' } });
  for (const now of [administrator.now, new Date(administrator.now.getTime() + 1000)]) {
    expect(await access.recordCurrentRoleAccessDecision({ ...administrator, now }, { changeId })).toEqual({
      ok: true, value: { removed: [obsolete] },
    });
  }
});

Then('unnecessary permissions are removed or assigned a tracked remediation', async ({ workforceScenario }) => {
  const { access, joiner, requester, obsoleteRequestId } = reviewFor(workforceScenario);
  expect(await access.getOwnJoinerAccessRequest(requester, { requestId: obsoleteRequestId })).toMatchObject({
    ok: true, value: { entitlement: obsolete, status: 'revoked' },
  });
  expect(await access.provisionJoinerAccess(operator(joiner, 'access.joiner_access.provision'), { requestId: obsoleteRequestId }))
    .toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await access.listOwnJoinerEntitlements(joiner, {})).toEqual({ ok: true, value: [retained] });
});

Then('required access remains subject to authorization', async ({ workforceScenario }) => {
  const { access, joiner, requester } = reviewFor(workforceScenario);
  const request = await access.requestJoinerAccess(requester, { joinerPrincipalId: joiner.principal.id, entitlement: required });
  if (!request.ok) throw new Error('Expected a request for the required entitlement');
  const provisioner = operator(joiner, 'access.joiner_access.provision');
  expect(await access.provisionJoinerAccess(provisioner, { requestId: request.value })).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await access.approveJoinerAccess(operator(joiner, 'access.joiner_access.approve'), { requestId: request.value }))
    .toEqual({ ok: true, value: true });
  expect(await access.provisionJoinerAccess(provisioner, { requestId: request.value })).toEqual({ ok: true, value: 'provisioned' });
  expect(await access.listOwnJoinerEntitlements(joiner, {})).toEqual({ ok: true, value: [required, retained] });
});
