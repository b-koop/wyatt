import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const assetReference = 'Laptop IT-507';
const input = { assetReference, custodyLocation: 'IT intake locker', disposition: 'inspection_required' } as const;
type ReturnFixture = Awaited<ReturnType<WorkforceScenario['prepareJoinerAccess']>> & {
  receiver: ExecutionContext;
  separationAt: Date;
};
const returns = new WeakMap<object, ReturnFixture>();

function operator(context: ExecutionContext, permission: string): ExecutionContext {
  return { ...context, principal: { ...context.principal, id: randomUUID() as ExecutionContext['principal']['id'], permissions: [permission] } };
}

function returnFor(scenario: object) {
  const fixture = returns.get(scenario);
  if (!fixture) throw new Error('Expected assigned equipment at separation');
  return fixture;
}

Given('a separating worker has assigned equipment', async ({ workforceScenario }) => {
  const { access, joiner } = await workforceScenario.prepareJoinerAccess();
  const receiver = operator(joiner, 'access.workplace_device.receive_return');
  expect(await access.registerWorkplaceDevice(operator(joiner, 'access.workplace_device.register'), {
    assetReference, assignedPrincipalId: joiner.principal.id,
  })).toEqual({ ok: true, value: true });
  expect(await access.getWorkplaceDeviceInventory(receiver, { assetReference })).toEqual({
    ok: true, value: { assetReference, custody: { kind: 'assigned', principalId: joiner.principal.id }, disposition: 'in_use' },
  });
  const separationAt = new Date(joiner.now.getTime() + 1000);
  expect(await access.recordWorkerAccessSeparation(operator(joiner, 'access.worker_separation.record'), {
    workerPrincipalId: joiner.principal.id, effectiveAt: separationAt,
  })).toEqual({ ok: true, value: true });
  returns.set(workforceScenario, { access, joiner, receiver, separationAt });
});

When('the administrator receives the returned equipment', async ({ workforceScenario }) => {
  const { access, joiner, receiver, separationAt } = returnFor(workforceScenario);
  expect(await access.receiveWorkplaceDeviceReturn(receiver, input)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await access.receiveWorkplaceDeviceReturn({ ...joiner, now: separationAt }, input)).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  expect(await access.receiveWorkplaceDeviceReturn({ ...receiver, now: separationAt }, input)).toEqual({ ok: true, value: true });
  expect(await access.receiveWorkplaceDeviceReturn({ ...receiver, now: separationAt }, {
    ...input, disposition: 'retired',
  })).toEqual({ ok: false, error: { code: 'conflict' } });
});

Then('the asset inventory reflects its new custody', async ({ workforceScenario }) => {
  const { access, joiner, receiver, separationAt } = returnFor(workforceScenario);
  expect(await access.getWorkplaceDeviceInventory({ ...receiver, now: separationAt }, { assetReference })).toMatchObject({
    ok: true, value: { assetReference, custody: { kind: 'organization', location: input.custodyLocation }, receivedAt: separationAt },
  });
  expect(await access.reportLostWorkplaceDevice({ ...joiner, now: separationAt }, { assetReference }))
    .toEqual({ ok: false, error: { code: 'not_found' } });
});

Then('the asset inventory reflects its disposition status', async ({ workforceScenario }) => {
  const { access, receiver, separationAt } = returnFor(workforceScenario);
  expect(await access.getWorkplaceDeviceInventory({ ...receiver, now: separationAt }, { assetReference })).toMatchObject({
    ok: true, value: { disposition: 'inspection_required' },
  });
  expect(await access.getWorkplaceDeviceInventory({
    ...receiver, now: separationAt, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, { assetReference })).toEqual({ ok: false, error: { code: 'not_found' } });
});
