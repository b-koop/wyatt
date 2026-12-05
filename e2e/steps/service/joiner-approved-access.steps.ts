import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

type JoinerFixture = Awaited<ReturnType<WorkforceScenario['prepareJoinerAccess']>> & {
  requester: ExecutionContext;
  approvedId?: string;
  pendingId?: string;
};
const scenarios = new WeakMap<object, JoinerFixture>();
const entitlement = 'Workplace handbook read access';

function operator(context: ExecutionContext, permission: string): ExecutionContext {
  return { ...context, principal: { ...context.principal, id: randomUUID() as ExecutionContext['principal']['id'], permissions: [permission] } };
}

Given('an employee or contractor has an authorized start', async ({ workforceScenario }) => {
  const { access, joiner } = await workforceScenario.prepareJoinerAccess();
  const requester = operator(joiner, 'access.joiner_access.request');
  expect(await access.requestJoinerAccess(requester, { joinerPrincipalId: joiner.principal.id, entitlement })).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  expect(await access.authorizeJoinerStart(operator(joiner, 'access.joiner_start.authorize'), {
    joinerPrincipalId: joiner.principal.id, startsAt: joiner.now,
  })).toEqual({ ok: true, value: true });
  scenarios.set(workforceScenario, { access, joiner, requester });
});

Given('an access request is approved', async ({ workforceScenario }) => {
  const fixture = scenarios.get(workforceScenario);
  if (!fixture) throw new Error('Expected an authorized joiner');
  const { access, joiner, requester } = fixture;
  const approved = await access.requestJoinerAccess(requester, { joinerPrincipalId: joiner.principal.id, entitlement });
  const pending = await access.requestJoinerAccess(requester, { joinerPrincipalId: joiner.principal.id, entitlement: 'Workplace handbook edit access' });
  if (!approved.ok || !pending.ok) throw new Error('Expected both requests to be recorded');
  fixture.approvedId = approved.value;
  fixture.pendingId = pending.value;
  const approver = operator(joiner, 'access.joiner_access.approve');
  expect(await access.approveJoinerAccess({
    ...approver, principal: { ...approver.principal, id: requester.principal.id },
  }, { requestId: approved.value })).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await access.approveJoinerAccess(approver, { requestId: approved.value })).toEqual({ ok: true, value: true });
  expect(await access.listOwnJoinerEntitlements(joiner, {})).toEqual({ ok: true, value: [] });
});

When('the administrator provisions the request', async ({ workforceScenario }) => {
  const fixture = scenarios.get(workforceScenario);
  if (!fixture?.approvedId || !fixture.pendingId) throw new Error('Expected approved and pending access requests');
  const { access, joiner } = fixture;
  const administrator = operator(joiner, 'access.joiner_access.provision');
  expect(await access.provisionJoinerAccess(joiner, { requestId: fixture.approvedId })).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await access.provisionJoinerAccess(administrator, { requestId: fixture.pendingId })).toEqual({ ok: false, error: { code: 'conflict' } });
  for (const now of [administrator.now, new Date(administrator.now.getTime() + 1000)]) {
    expect(await access.provisionJoinerAccess({ ...administrator, now }, { requestId: fixture.approvedId }))
      .toEqual({ ok: true, value: 'provisioned' });
  }
});

Then('only approved access is made available', async ({ workforceScenario }) => {
  const fixture = scenarios.get(workforceScenario);
  if (!fixture) throw new Error('Expected an authorized joiner');
  const { access, joiner } = fixture;
  expect(await access.listOwnJoinerEntitlements(joiner, {})).toEqual({ ok: true, value: [entitlement] });
  expect(await access.listOwnJoinerEntitlements({
    ...joiner, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, {})).toEqual({ ok: true, value: [] });
});

Then('the provisioning result or failure is recorded for the requester', async ({ workforceScenario }) => {
  const fixture = scenarios.get(workforceScenario);
  if (!fixture?.approvedId) throw new Error('Expected a provisioned request');
  const { access, joiner, requester } = fixture;
  expect(await access.getOwnJoinerAccessRequest(requester, { requestId: fixture.approvedId })).toEqual({
    ok: true, value: { requestId: fixture.approvedId, entitlement, status: 'provisioned' },
  });
  expect(await access.getOwnJoinerAccessRequest(joiner, { requestId: fixture.approvedId })).toEqual({
    ok: false, error: { code: 'not_found' },
  });
});
