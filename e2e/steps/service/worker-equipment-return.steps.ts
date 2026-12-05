import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const assetReference = 'Assigned laptop';
const custodyLocation = 'Equipment intake desk';
const input = { assetReference };
const notFound = { ok: false, error: { code: 'not_found' } };
type Access = Awaited<ReturnType<WorkforceScenario['prepareJoinerAccess']>>['access'];
type Fixture = { access: Access; administrator: ExecutionContext; worker: ExecutionContext };
const assignments = new WeakMap<WorkforceScenario, Fixture & { receiver: ExecutionContext; endsAt: Date; receivedAt: Date }>();

function assignmentFor(scenario: WorkforceScenario) {
  const assignment = assignments.get(scenario);
  if (!assignment) throw new Error('Expected an assigned device');
  return assignment;
}

async function assignEquipment(workforceScenario: WorkforceScenario, fixture: Fixture) {
  const { access, administrator, worker } = fixture;
  const principal = administrator.principal;
  const endsAt = new Date(worker.now.getTime() + 1000);
  const receivedAt = new Date(endsAt.getTime() + 1000);
  expect(await access.registerWorkplaceDevice({
    ...administrator, principal: { ...principal, permissions: ['access.workplace_device.register'] },
  }, { assetReference, assignedPrincipalId: worker.principal.id })).toEqual({ ok: true, value: true });
  expect(await access.recordWorkerAccessSeparation({
    ...administrator, principal: { ...principal, permissions: ['access.worker_separation.record'] },
  }, { workerPrincipalId: worker.principal.id, effectiveAt: endsAt })).toEqual({ ok: true, value: true });
  const receiver = {
    ...administrator, now: receivedAt, principal: { ...principal, permissions: ['access.workplace_device.receive_return'] },
  };
  assignments.set(workforceScenario, { ...fixture, receiver, endsAt, receivedAt });
}

Given('the contractor holds assigned organizational equipment', async ({ workforceScenario }) => {
  const { access, administrator, contractor } = await workforceScenario.prepareContractorEngagementAccess();
  await assignEquipment(workforceScenario, { access, administrator, worker: contractor });
});

Given('the employee has an equipment item in their custody', async ({ workforceScenario }) => {
  const { access, joiner: worker } = await workforceScenario.prepareJoinerAccess();
  const administrator = {
    ...worker, principal: { ...worker.principal, id: randomUUID() as ExecutionContext['principal']['id'] },
  };
  await assignEquipment(workforceScenario, { access, administrator, worker });
  expect(await access.confirmOwnWorkplaceDeviceReceipt(worker, input)).toEqual({ ok: true, value: true });
});

async function returnEquipment(workforceScenario: WorkforceScenario) {
  const { access, worker, receiver, endsAt } = assignmentFor(workforceScenario);
  const handoff = { ...worker, now: endsAt };
  expect(await access.recordOwnWorkplaceDeviceReturnHandoff(worker, input)).toEqual(notFound);
  expect(await access.recordOwnWorkplaceDeviceReturnHandoff(receiver, input)).toEqual(notFound);
  expect(await access.recordOwnWorkplaceDeviceReturnHandoff({
    ...handoff, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, input)).toEqual(notFound);
  expect(await access.recordOwnWorkplaceDeviceReturnHandoff(handoff, input)).toEqual({ ok: true, value: true });
  expect(await access.getOwnWorkplaceDeviceReturnStatus(handoff, input)).toEqual({
    ok: true, value: { assetReference, status: 'awaiting_receipt', handedOffAt: endsAt },
  });
  expect(await access.getWorkplaceDeviceInventory({ ...receiver, now: endsAt }, input)).toMatchObject({
    ok: true, value: { custody: { kind: 'assigned', principalId: worker.principal.id } },
  });
  expect(await access.receiveWorkplaceDeviceReturn(receiver, { assetReference, custodyLocation, disposition: 'inspection_required' }))
    .toEqual({ ok: true, value: true });
}

When('the contractor returns the equipment', async ({ workforceScenario }) => {
  await returnEquipment(workforceScenario);
});

When('the employee returns the item', async ({ workforceScenario }) => {
  await returnEquipment(workforceScenario);
});

Then('the return status is recorded', async ({ workforceScenario }) => {
  const { access, worker, receiver, endsAt, receivedAt } = assignmentFor(workforceScenario);
  const context = { ...worker, now: receivedAt };
  expect(await access.recordOwnWorkplaceDeviceReturnHandoff(context, input)).toEqual({ ok: true, value: true });
  expect(await access.getOwnWorkplaceDeviceReturnStatus(context, input)).toEqual({
    ok: true, value: { assetReference, status: 'received', handedOffAt: endsAt, receivedAt },
  });
  expect(await access.getOwnWorkplaceDeviceReturnStatus(receiver, input)).toEqual(notFound);
});

async function verifyResultingCustody(workforceScenario: WorkforceScenario) {
  const { access, receiver, receivedAt } = assignmentFor(workforceScenario);
  expect(await access.getWorkplaceDeviceInventory(receiver, input)).toEqual({
    ok: true, value: { assetReference, custody: { kind: 'organization', location: custodyLocation },
      disposition: 'inspection_required', receivedAt },
  });
}

Then('the resulting custody status is recorded', async ({ workforceScenario }) => {
  await verifyResultingCustody(workforceScenario);
});

Then("the item's resulting custody status is recorded", async ({ workforceScenario }) => {
  await verifyResultingCustody(workforceScenario);
});
