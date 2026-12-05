import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const assetReference = 'Employee laptop';
const input = { assetReference };
const notFound = { ok: false, error: { code: 'not_found' } };
type Fixture = Awaited<ReturnType<WorkforceScenario['prepareJoinerAccess']>>;
const assignments = new WeakMap<WorkforceScenario, Fixture & { reader: ExecutionContext; confirmedAt: Date }>();

function assignmentFor(scenario: WorkforceScenario) {
  const assignment = assignments.get(scenario);
  if (!assignment) throw new Error('Expected an equipment assignment');
  return assignment;
}

Given('an equipment item is assigned to the employee', async ({ workforceScenario }) => {
  const fixture = await workforceScenario.prepareJoinerAccess();
  const { access, joiner } = fixture;
  const inventoryPrincipal = { ...joiner.principal, id: randomUUID() as ExecutionContext['principal']['id'] };
  const registrar = { ...joiner, principal: { ...inventoryPrincipal, permissions: ['access.workplace_device.register'] } };
  const reader = { ...joiner, principal: { ...inventoryPrincipal, permissions: ['access.workplace_device.receive_return'] } };
  expect(await access.registerWorkplaceDevice(registrar, { assetReference, assignedPrincipalId: joiner.principal.id }))
    .toEqual({ ok: true, value: true });
  expect(await access.getWorkplaceDeviceInventory(reader, input)).toEqual({
    ok: true, value: { assetReference, custody: { kind: 'assigned', principalId: joiner.principal.id }, disposition: 'in_use' },
  });
  assignments.set(workforceScenario, { ...fixture, reader, confirmedAt: new Date(joiner.now.getTime() + 1000) });
});

When('the employee confirms receipt', async ({ workforceScenario }) => {
  const { access, joiner, reader, confirmedAt } = assignmentFor(workforceScenario);
  const employee = { ...joiner, now: confirmedAt };
  expect(await access.confirmOwnWorkplaceDeviceReceipt({ ...reader, now: confirmedAt }, input)).toEqual(notFound);
  expect(await access.confirmOwnWorkplaceDeviceReceipt({
    ...employee, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, input)).toEqual(notFound);
  expect(await access.confirmOwnWorkplaceDeviceReceipt(employee, input)).toEqual({ ok: true, value: true });
  expect(await access.confirmOwnWorkplaceDeviceReceipt({
    ...employee, now: new Date(confirmedAt.getTime() + 1000),
  }, input)).toEqual({ ok: true, value: true });
});

Then('the assignment records the employee plus the item', async ({ workforceScenario }) => {
  const { access, joiner, reader, confirmedAt } = assignmentFor(workforceScenario);
  expect(await access.getWorkplaceDeviceInventory({ ...reader, now: confirmedAt }, input)).toMatchObject({
    ok: true, value: { assetReference, custody: { kind: 'assigned', principalId: joiner.principal.id } },
  });
});

Then('the assignment records the custody date', async ({ workforceScenario }) => {
  const { access, joiner, reader, confirmedAt } = assignmentFor(workforceScenario);
  expect(await access.getWorkplaceDeviceInventory(reader, input)).toEqual({
    ok: true, value: { assetReference, custody: { kind: 'assigned', principalId: joiner.principal.id }, disposition: 'in_use' },
  });
  expect(await access.getWorkplaceDeviceInventory({ ...reader, now: new Date(confirmedAt.getTime() + 1000) }, input))
    .toMatchObject({ ok: true, value: { custodyConfirmedAt: confirmedAt } });
});
