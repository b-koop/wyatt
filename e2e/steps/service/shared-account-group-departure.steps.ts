import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

type Group = { id: string; original: string; rotationRequired: boolean; replacement?: string };
type GroupScenario = Awaited<ReturnType<WorkforceScenario['prepareJoinerAccess']>> & {
  remaining: ExecutionContext;
  administrator: ExecutionContext;
  groups: Group[];
};
const fixtures = new WeakMap<object, GroupScenario>();
const unavailable = { ok: false, error: { code: 'not_found' } };

function fixtureFor(scenario: object) {
  const fixture = fixtures.get(scenario);
  if (!fixture) throw new Error('Expected configured shared account groups');
  return fixture;
}

Given('a worker leaves a group that can use a shared account', async ({ workforceScenario }) => {
  const { access, joiner } = await workforceScenario.prepareJoinerAccess();
  const remaining = { ...joiner, principal: { ...joiner.principal, id: randomUUID() as ExecutionContext['principal']['id'] } };
  const administrator = {
    ...joiner, principal: { ...joiner.principal, id: randomUUID() as ExecutionContext['principal']['id'],
      permissions: ['access.shared_account.manage'] },
  };
  const groups: Group[] = [];
  for (const rotateOnDeparture of [true, false]) {
    const created = await access.createSharedAccountGroup(administrator, {
      accountReference: rotateOnDeparture ? 'Shared support desk' : 'Shared training station',
      rotateOnDeparture, memberPrincipalIds: [joiner.principal.id, remaining.principal.id],
    });
    if (!created.ok) throw new Error('Expected a configured shared account group');
    const { groupId, authenticator } = created.value;
    for (const member of [joiner, remaining]) {
      expect(await access.verifyOwnSharedAccountAuthenticator(member, { groupId, authenticator })).toEqual({ ok: true, value: true });
    }
    groups.push({ id: groupId, original: authenticator, rotationRequired: rotateOnDeparture });
  }
  fixtures.set(workforceScenario, { access, joiner, remaining, administrator, groups });
});

When("the administrator updates the group's access", async ({ workforceScenario }) => {
  const { access, joiner, administrator, groups } = fixtureFor(workforceScenario);
  for (const group of groups) {
    const input = { groupId: group.id, memberPrincipalId: joiner.principal.id };
    expect(await access.removeSharedAccountGroupMember(joiner, input)).toEqual({ ok: false, error: { code: 'forbidden' } });
    const removed = await access.removeSharedAccountGroupMember(administrator, input);
    if (!removed.ok) throw new Error('Expected the departing member to be removed');
    expect(removed.value.rotated).toBe(group.rotationRequired);
    group.replacement = removed.value.authenticator;
    expect(await access.removeSharedAccountGroupMember(administrator, input)).toEqual(unavailable);
  }
});

Then("the departed worker's individual access is removed", async ({ workforceScenario }) => {
  const { access, joiner, groups } = fixtureFor(workforceScenario);
  for (const group of groups) {
    expect(await access.verifyOwnSharedAccountAuthenticator(joiner, { groupId: group.id, authenticator: group.original }))
      .toEqual(unavailable);
    if (group.replacement) {
      expect(await access.verifyOwnSharedAccountAuthenticator(joiner, { groupId: group.id, authenticator: group.replacement }))
        .toEqual(unavailable);
    }
  }
});

Then('the shared authenticator is changed when required by the account procedure', async ({ workforceScenario }) => {
  const { access, remaining, groups } = fixtureFor(workforceScenario);
  for (const group of groups) {
    if (group.rotationRequired) {
      if (!group.replacement) throw new Error('Expected a replacement authenticator');
      expect(await access.verifyOwnSharedAccountAuthenticator(remaining, { groupId: group.id, authenticator: group.original }))
        .toEqual(unavailable);
      expect(await access.verifyOwnSharedAccountAuthenticator(remaining, { groupId: group.id, authenticator: group.replacement }))
        .toEqual({ ok: true, value: true });
    } else {
      expect(group.replacement === undefined).toBe(true);
      expect(await access.verifyOwnSharedAccountAuthenticator(remaining, { groupId: group.id, authenticator: group.original }))
        .toEqual({ ok: true, value: true });
    }
  }
});
