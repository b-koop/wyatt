import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const assetReference = 'Contractor laptop';
const input = { assetReference };
const notFound = { ok: false, error: { code: 'not_found' } };
const assignments = new WeakMap<WorkforceScenario, Awaited<ReturnType<WorkforceScenario['prepareContractorEngagementAccess']>>>();

function assignmentFor(scenario: WorkforceScenario) {
  const assignment = assignments.get(scenario);
  if (!assignment) throw new Error('Expected a contractor equipment assignment');
  return assignment;
}

Given("equipment is assigned for the contractor's engagement", async ({ workforceScenario }) => {
  const assignment = await workforceScenario.prepareContractorEngagementAccess();
  const { access, administrator, contractor } = assignment;
  const registrar = { ...administrator, principal: { ...administrator.principal, permissions: ['access.workplace_device.register'] } };
  expect(await access.registerWorkplaceDevice(registrar, {
    ...input, assignedPrincipalId: contractor.principal.id,
  })).toEqual({ ok: true, value: true });
  assignments.set(workforceScenario, assignment);
});

When('the contractor confirms receipt', async ({ workforceScenario }) => {
  const { access, administrator, contractor } = assignmentFor(workforceScenario);
  expect(await access.confirmOwnWorkplaceDeviceReceipt(administrator, input)).toEqual(notFound);
  expect(await access.confirmOwnWorkplaceDeviceReceipt({
    ...contractor, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, input)).toEqual(notFound);
  expect(await access.confirmOwnWorkplaceDeviceReceipt(contractor, input)).toEqual({ ok: true, value: true });
  expect(await access.confirmOwnWorkplaceDeviceReceipt({
    ...contractor, now: new Date(contractor.now.getTime() + 1000),
  }, input)).toEqual({ ok: true, value: true });
});

Then('the assignment records the item', async ({ workforceScenario }) => {
  const { access, administrator, contractor } = assignmentFor(workforceScenario);
  const reader = { ...administrator, principal: { ...administrator.principal, permissions: ['access.workplace_device.receive_return'] } };
  expect(await access.getWorkplaceDeviceInventory({ ...reader, now: new Date(contractor.now.getTime() + 1000) }, input))
    .toMatchObject({ ok: true, value: { assetReference, custodyConfirmedAt: contractor.now } });
});

Then("the assignment records the contractor's custody", async ({ workforceScenario }) => {
  const { access, administrator, contractor } = assignmentFor(workforceScenario);
  const reader = { ...administrator, principal: { ...administrator.principal, permissions: ['access.workplace_device.receive_return'] } };
  expect(await access.getWorkplaceDeviceInventory(reader, input)).toEqual({
    ok: true, value: {
      assetReference, custody: { kind: 'assigned', principalId: contractor.principal.id },
      disposition: 'in_use', custodyConfirmedAt: contractor.now,
    },
  });
});
