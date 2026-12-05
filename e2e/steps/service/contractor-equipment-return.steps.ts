import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const assetReference = 'Engagement laptop';
const custodyLocation = 'Equipment intake desk';
const input = { assetReference };
const notFound = { ok: false, error: { code: 'not_found' } };
type Fixture = Awaited<ReturnType<WorkforceScenario['prepareContractorEngagementAccess']>>;
const assignments = new WeakMap<WorkforceScenario, Fixture & { receiver: ExecutionContext; endsAt: Date; receivedAt: Date }>();

function assignmentFor(scenario: WorkforceScenario) {
  const assignment = assignments.get(scenario);
  if (!assignment) throw new Error('Expected an assigned device');
  return assignment;
}

Given('the contractor holds assigned organizational equipment', async ({ workforceScenario }) => {
  const fixture = await workforceScenario.prepareContractorEngagementAccess();
  const { access, administrator, contractor } = fixture;
  const principal = administrator.principal;
  const endsAt = new Date(contractor.now.getTime() + 1000);
  const receivedAt = new Date(endsAt.getTime() + 1000);
  expect(await access.registerWorkplaceDevice({
    ...administrator, principal: { ...principal, permissions: ['access.workplace_device.register'] },
  }, { assetReference, assignedPrincipalId: contractor.principal.id })).toEqual({ ok: true, value: true });
  expect(await access.recordWorkerAccessSeparation({
    ...administrator, principal: { ...principal, permissions: ['access.worker_separation.record'] },
  }, { workerPrincipalId: contractor.principal.id, effectiveAt: endsAt })).toEqual({ ok: true, value: true });
  const receiver = {
    ...administrator, now: receivedAt, principal: { ...principal, permissions: ['access.workplace_device.receive_return'] },
  };
  assignments.set(workforceScenario, { ...fixture, receiver, endsAt, receivedAt });
});

When('the contractor returns the equipment', async ({ workforceScenario }) => {
  const { access, contractor, receiver, endsAt } = assignmentFor(workforceScenario);
  const handoff = { ...contractor, now: endsAt };
  expect(await access.recordOwnWorkplaceDeviceReturnHandoff(contractor, input)).toEqual(notFound);
  expect(await access.recordOwnWorkplaceDeviceReturnHandoff(receiver, input)).toEqual(notFound);
  expect(await access.recordOwnWorkplaceDeviceReturnHandoff({
    ...handoff, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, input)).toEqual(notFound);
  expect(await access.recordOwnWorkplaceDeviceReturnHandoff(handoff, input)).toEqual({ ok: true, value: true });
  expect(await access.getOwnWorkplaceDeviceReturnStatus(handoff, input)).toEqual({
    ok: true, value: { assetReference, status: 'awaiting_receipt', handedOffAt: endsAt },
  });
  expect(await access.getWorkplaceDeviceInventory({ ...receiver, now: endsAt }, input)).toMatchObject({
    ok: true, value: { custody: { kind: 'assigned', principalId: contractor.principal.id } },
  });
  expect(await access.receiveWorkplaceDeviceReturn(receiver, { assetReference, custodyLocation, disposition: 'inspection_required' }))
    .toEqual({ ok: true, value: true });
});

Then('the return status is recorded', async ({ workforceScenario }) => {
  const { access, contractor, receiver, endsAt, receivedAt } = assignmentFor(workforceScenario);
  const context = { ...contractor, now: receivedAt };
  expect(await access.recordOwnWorkplaceDeviceReturnHandoff(context, input)).toEqual({ ok: true, value: true });
  expect(await access.getOwnWorkplaceDeviceReturnStatus(context, input)).toEqual({
    ok: true, value: { assetReference, status: 'received', handedOffAt: endsAt, receivedAt },
  });
  expect(await access.getOwnWorkplaceDeviceReturnStatus(receiver, input)).toEqual(notFound);
});

Then('the resulting custody status is recorded', async ({ workforceScenario }) => {
  const { access, receiver, receivedAt } = assignmentFor(workforceScenario);
  expect(await access.getWorkplaceDeviceInventory(receiver, input)).toEqual({
    ok: true, value: { assetReference, custody: { kind: 'organization', location: custodyLocation },
      disposition: 'inspection_required', receivedAt },
  });
});
