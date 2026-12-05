import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { MoverAccessReconciliation } from '@wyatt/access';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';
import { verifySoftwareAccessRemoved } from './software-access-separation.steps';

type MoverFixture = Awaited<ReturnType<WorkforceScenario['prepareJoinerAccess']>> & {
  changeId: string;
  administrator: ExecutionContext;
  review?: MoverAccessReconciliation;
};
const movers = new WeakMap<object, MoverFixture>();
const retained = 'Workplace handbook';
const obsolete = 'Old department schedule';
const newlyAuthorized = 'New department schedule';

function operator(context: ExecutionContext, permission: string): ExecutionContext {
  return { ...context, principal: { ...context.principal, id: randomUUID() as ExecutionContext['principal']['id'], permissions: [permission] } };
}

Given('an employee or contractor has an approved role or location change', async ({ workforceScenario }) => {
  const { access, joiner } = await workforceScenario.prepareJoinerAccess();
  expect(await access.authorizeJoinerStart(operator(joiner, 'access.joiner_start.authorize'), {
    joinerPrincipalId: joiner.principal.id, startsAt: joiner.now,
  })).toEqual({ ok: true, value: true });
  const requester = operator(joiner, 'access.joiner_access.request');
  const approver = operator(joiner, 'access.joiner_access.approve');
  const provisioner = operator(joiner, 'access.joiner_access.provision');
  for (const entitlement of [retained, obsolete]) {
    const requested = await access.requestJoinerAccess(requester, { joinerPrincipalId: joiner.principal.id, entitlement });
    if (!requested.ok) throw new Error('Expected an existing access request');
    expect(await access.approveJoinerAccess(approver, { requestId: requested.value })).toEqual({ ok: true, value: true });
    expect(await access.provisionJoinerAccess(provisioner, { requestId: requested.value })).toEqual({ ok: true, value: 'provisioned' });
  }
  const input = {
    workerPrincipalId: joiner.principal.id, approvalReference: 'Approved department change M-51',
    authorizedEntitlements: [retained, newlyAuthorized],
  };
  const administrator = operator(joiner, 'access.mover_change.reconcile');
  expect(await access.recordApprovedMoverAccessChange(administrator, input)).toEqual({ ok: false, error: { code: 'forbidden' } });
  const change = await access.recordApprovedMoverAccessChange(operator(joiner, 'access.mover_change.record_approval'), input);
  if (!change.ok) throw new Error('Expected an approved change');
  movers.set(workforceScenario, { access, joiner, changeId: change.value, administrator });
});

When('the administrator reviews the changed access needs', async ({ workforceScenario }) => {
  const fixture = movers.get(workforceScenario);
  if (!fixture) throw new Error('Expected an approved mover event');
  const { access, joiner, changeId, administrator } = fixture;
  expect(await access.reconcileMoverAccess(joiner, { changeId })).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await access.reconcileMoverAccess({ ...administrator, organizationId: randomUUID() as ExecutionContext['organizationId'] }, { changeId }))
    .toEqual({ ok: false, error: { code: 'not_found' } });
  const review = await access.reconcileMoverAccess(administrator, { changeId });
  if (!review.ok) throw new Error('Expected a recorded reconciliation');
  fixture.review = review.value;
});

Then('newly authorized access is distinguished from existing access', async ({ workforceScenario }) => {
  expect(movers.get(workforceScenario)?.review).toMatchObject({ newlyAuthorized: [newlyAuthorized], retained: [retained] });
});

Then('access no longer needed is removed or tracked for removal', async ({ workforceScenario }) => {
  const fixture = movers.get(workforceScenario);
  if (!fixture) return verifySoftwareAccessRemoved(workforceScenario);
  const { access, joiner, changeId, administrator } = fixture;
  expect(await access.reconcileMoverAccess(operator(joiner, 'access.mover_change.reconcile'), { changeId })).toEqual({
    ok: true, value: {
      newlyAuthorized: [newlyAuthorized], retained: [retained],
      pendingRemoval: [{ entitlement: obsolete, responsiblePrincipalId: administrator.principal.id }],
    },
  });
  expect(await access.listOwnJoinerEntitlements(joiner, {})).toEqual({ ok: true, value: [obsolete, retained] });
});
