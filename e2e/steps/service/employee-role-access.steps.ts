import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const role = {
  name: 'Project coordinator',
  access: [
    { entitlement: 'Project workspace', workPurpose: 'Coordinate project deliverables' },
    { entitlement: 'Team calendar', workPurpose: 'Schedule project meetings' },
  ],
};
const notFound = { ok: false, error: { code: 'not_found' } };
type Fixture = Awaited<ReturnType<WorkforceScenario['prepareJoinerAccess']>>;
const onboarding = new WeakMap<WorkforceScenario, Fixture & { requestIds: string[]; startsAt: Date }>();

function setup(scenario: WorkforceScenario) {
  const state = onboarding.get(scenario);
  if (!state) throw new Error('Expected a scheduled employee start');
  return state;
}

function operator(context: ExecutionContext, permission: string): ExecutionContext {
  return { ...context, principal: { ...context.principal, id: randomUUID() as ExecutionContext['principal']['id'], permissions: [permission] } };
}

Given('an employee has an approved start date', async ({ workforceScenario }) => {
  const fixture = await workforceScenario.prepareJoinerAccess();
  onboarding.set(workforceScenario, { ...fixture, requestIds: [], startsAt: new Date(fixture.joiner.now.getTime() + 1000) });
});

Given('the employee has an assigned role', async ({ workforceScenario }) => {
  const { access, joiner, startsAt } = setup(workforceScenario);
  const input = { joinerPrincipalId: joiner.principal.id, startsAt, assignedRole: role };
  expect(await access.authorizeJoinerStart(joiner, input)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await access.authorizeJoinerStart(operator(joiner, 'access.joiner_start.authorize'), input))
    .toEqual({ ok: true, value: true });
});

When('the employee requests access needed for that role', async ({ workforceScenario }) => {
  const { access, joiner, requestIds } = setup(workforceScenario);
  for (const { entitlement } of role.access) {
    const result = await access.requestOwnAssignedRoleAccess(joiner, { entitlement });
    if (!result.ok) throw new Error('Expected the employee to request access for the assigned role');
    requestIds.push(result.value);
  }
});

Then('each requested access item has a stated work purpose', async ({ workforceScenario }) => {
  const { access, joiner, requestIds } = setup(workforceScenario);
  for (const [index, requestId] of requestIds.entries()) {
    expect(await access.getOwnJoinerAccessRequest(joiner, { requestId })).toMatchObject({
      ok: true, value: role.access[index],
    });
  }
});

Then('each requested access item has an approval status', async ({ workforceScenario }) => {
  const { access, joiner, requestIds } = setup(workforceScenario);
  for (const requestId of requestIds) {
    expect(await access.getOwnJoinerAccessRequest(joiner, { requestId })).toMatchObject({
      ok: true, value: { status: 'pending_approval' },
    });
  }
});

Then('access outside the approved role remains unavailable', async ({ workforceScenario }) => {
  const { access, joiner, requestIds, startsAt } = setup(workforceScenario);
  const entitlement = 'Payroll administration';
  expect(await access.requestOwnAssignedRoleAccess(joiner, { entitlement })).toEqual(notFound);
  expect(await access.requestJoinerAccess(operator(joiner, 'access.joiner_access.request'), {
    joinerPrincipalId: joiner.principal.id, entitlement,
  })).toEqual(notFound);
  expect(await access.requestOwnAssignedRoleAccess({
    ...joiner, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, { entitlement: role.access[0]!.entitlement })).toEqual(notFound);
  expect(await access.listOwnJoinerEntitlements(joiner, {})).toEqual({ ok: true, value: [] });
  const requestId = requestIds[0]!;
  expect(await access.approveJoinerAccess(operator(joiner, 'access.joiner_access.approve'), { requestId }))
    .toEqual({ ok: true, value: true });
  expect(await access.provisionJoinerAccess({ ...operator(joiner, 'access.joiner_access.provision'), now: startsAt }, { requestId }))
    .toEqual({ ok: true, value: 'provisioned' });
  expect(await access.listOwnJoinerEntitlements({ ...joiner, now: startsAt }, {})).toEqual({
    ok: true, value: [role.access[0]!.entitlement],
  });
});
