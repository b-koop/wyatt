import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { MoverAccessReconciliation } from '@wyatt/access';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const previousAccess = 'Former department workspace';
const changedAccess = 'New department workspace';
const workPurpose = 'Coordinate delivery in the new department';
const notFound = { ok: false, error: { code: 'not_found' } };
type Fixture = Awaited<ReturnType<WorkforceScenario['prepareJoinerAccess']>>;
const changes = new WeakMap<WorkforceScenario, Fixture & { changeId: string; reviewer: ExecutionContext; review?: MoverAccessReconciliation }>();

function changeFor(scenario: WorkforceScenario) {
  const change = changes.get(scenario);
  if (!change) throw new Error('Expected an approved role or work-location change');
  return change;
}

function operator(context: ExecutionContext, permission: string): ExecutionContext {
  return { ...context, principal: { ...context.principal, id: randomUUID() as ExecutionContext['principal']['id'], permissions: [permission] } };
}

Given('an employee has an approved role or work-location change', async ({ workforceScenario }) => {
  const fixture = await workforceScenario.prepareJoinerAccess();
  const { access, joiner } = fixture;
  const workerPrincipalId = joiner.principal.id;
  expect(await access.authorizeJoinerStart(operator(joiner, 'access.joiner_start.authorize'), {
    joinerPrincipalId: workerPrincipalId, startsAt: joiner.now,
  })).toEqual({ ok: true, value: true });
  const previous = await access.requestJoinerAccess(operator(joiner, 'access.joiner_access.request'), {
    joinerPrincipalId: workerPrincipalId, entitlement: previousAccess,
  });
  if (!previous.ok) throw new Error('Expected the initial access request');
  const requestId = previous.value;
  expect(await access.approveJoinerAccess(operator(joiner, 'access.joiner_access.approve'), { requestId }))
    .toEqual({ ok: true, value: true });
  expect(await access.provisionJoinerAccess(operator(joiner, 'access.joiner_access.provision'), { requestId }))
    .toEqual({ ok: true, value: 'provisioned' });
  const approved = await access.recordApprovedMoverAccessChange(operator(joiner, 'access.mover_change.record_approval'), {
    workerPrincipalId, approvalReference: 'Approved department move', workPurpose, authorizedEntitlements: [changedAccess],
  });
  if (!approved.ok) throw new Error('Expected an approved access change');
  changes.set(workforceScenario, { ...fixture, changeId: approved.value, reviewer: operator(joiner, 'access.mover_change.reconcile') });
});

When('the employee requests access for the changed work', async ({ workforceScenario }) => {
  const { access, joiner, reviewer, changeId } = changeFor(workforceScenario);
  const input = { changeId, entitlement: changedAccess };
  expect(await access.reconcileMoverAccess(reviewer, { changeId })).toEqual(notFound);
  expect(await access.requestOwnMoverAccess(reviewer, input)).toEqual(notFound);
  expect(await access.requestOwnMoverAccess(joiner, { changeId, entitlement: previousAccess })).toEqual(notFound);
  expect(await access.requestOwnMoverAccess({
    ...joiner, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, input)).toEqual(notFound);
  expect(await access.requestOwnMoverAccess(joiner, input)).toEqual({ ok: true, value: true });
  expect(await access.requestOwnMoverAccess(joiner, input)).toEqual({ ok: true, value: true });
});

Then('the request is reviewed against the new work purpose', async ({ workforceScenario }) => {
  const change = changeFor(workforceScenario);
  const { access, joiner, reviewer, changeId } = change;
  expect(await access.reconcileMoverAccess(joiner, { changeId })).toEqual({ ok: false, error: { code: 'forbidden' } });
  const review = await access.reconcileMoverAccess(reviewer, { changeId });
  if (!review.ok) throw new Error('Expected the employee request to be reviewed');
  expect(review.value).toMatchObject({
    requestedAccess: { workPurpose, entitlements: [changedAccess] }, newlyAuthorized: [changedAccess],
  });
  change.review = review.value;
});

Then('access no longer needed is identified for removal', async ({ workforceScenario }) => {
  const { access, joiner, reviewer, review } = changeFor(workforceScenario);
  expect(review?.pendingRemoval).toEqual([{ entitlement: previousAccess, responsiblePrincipalId: reviewer.principal.id }]);
  expect(await access.listOwnJoinerEntitlements(joiner, {})).toEqual({ ok: true, value: [previousAccess] });
});
