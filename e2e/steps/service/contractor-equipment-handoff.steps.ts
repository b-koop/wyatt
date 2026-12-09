import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const assetReference = 'LT-001';
const states = new WeakMap<object, {
  access: Awaited<ReturnType<WorkforceScenario['prepareContractorEngagementAccess']>>['access'];
  contractor: ExecutionContext;
  administrator: ExecutionContext;
  opsOwner?: ExecutionContext;
  fulfiller?: ExecutionContext;
  handoffReference?: string;
  serialNumber?: string;
  handedOffAt?: Date;
}>();

type State = NonNullable<ReturnType<typeof states.get>>;

function stateFor(scenario: object): State {
  const state = states.get(scenario);
  if (!state) throw new Error('Expected the synthetic contractor equipment rehearsal');
  return state;
}

function permitted(context: ExecutionContext, permission: string): ExecutionContext {
  return {
    ...context,
    principal: {
      ...context.principal,
      id: randomUUID() as ExecutionContext['principal']['id'],
      permissions: [permission],
    },
  };
}

Given('a synthetic contractor equipment rehearsal has one laptop assignment {string} for Riley Morgan', async ({ workforceScenario }, reference: string) => {
  expect(reference).toBe(assetReference);
  const { access, administrator, contractor } = await workforceScenario.prepareContractorEngagementAccess();
  const opsOwner = permitted(administrator, 'access.workplace_device.receive_return');
  const assigned = await access.registerWorkplaceDevice(
    permitted(administrator, 'access.workplace_device.register'),
    {
      assetReference,
      assignedPrincipalId: contractor.principal.id,
      supportOwnerPrincipalId: opsOwner.principal.id,
    },
  );
  expect(assigned).toEqual({ ok: true, value: true });
  states.set(workforceScenario, { access, administrator, contractor, opsOwner });
});

Given('an already-authorized equipment fulfiller is signed in as Jordan', async ({ workforceScenario }) => {
  stateFor(workforceScenario).fulfiller = permitted(
    stateFor(workforceScenario).administrator,
    'access.workplace_device.handoff.report',
  );
});

Given('assignment {string} identifies laptop serial {string}', async ({ workforceScenario }, reference: string, serialNumber: string) => {
  expect(reference).toBe(assetReference);
  stateFor(workforceScenario).serialNumber = serialNumber;
});

When('Jordan records handoff reference {string} for that assignment', async ({ workforceScenario }, reference: string) => {
  const state = stateFor(workforceScenario);
  if (!state.fulfiller || !state.serialNumber) throw new Error('Expected an authorized fulfiller and assigned serial');
  state.handoffReference = reference;
  state.handedOffAt = new Date(state.fulfiller.now);
  const input = {
    assetReference,
    handoffReference: state.handoffReference,
    serialNumber: state.serialNumber,
  };
  expect(await state.access.reportWorkplaceDeviceHandoff({
    ...state.fulfiller,
    principal: { ...state.fulfiller.principal, permissions: [] },
  }, input)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await state.access.reportWorkplaceDeviceHandoff(state.fulfiller, input)).toEqual({ ok: true, value: true });
});

Then('the assignment records Jordan, the handoff time, serial and reference', async ({ workforceScenario }) => {
  const state = stateFor(workforceScenario);
  if (!state.fulfiller || !state.opsOwner || !state.handoffReference || !state.serialNumber || !state.handedOffAt) {
    throw new Error('Expected a recorded handoff report');
  }
  expect(await state.access.getWorkplaceDeviceInventory(state.opsOwner, { assetReference })).toMatchObject({
    ok: true,
    value: {
      assetReference,
      handoff: {
        handoffReference: state.handoffReference,
        serialNumber: state.serialNumber,
        reportedAt: state.handedOffAt,
        reportedBy: state.fulfiller.principal.id,
        status: 'awaiting_acknowledgement',
      },
    },
  });
});

Then('the assignment shows that contractor acknowledgement is still outstanding', async ({ workforceScenario }) => {
  const state = stateFor(workforceScenario);
  if (!state.opsOwner) throw new Error('Expected the accountable Ops fixture');
  expect(await state.access.getWorkplaceDeviceInventory(state.opsOwner, { assetReference })).toMatchObject({
    ok: true, value: { handoff: { status: 'awaiting_acknowledgement' } },
  });
});

Then('approval, assignment and the reported handoff alone do not establish confirmed receipt', async ({ workforceScenario }) => {
  const state = stateFor(workforceScenario);
  if (!state.opsOwner) throw new Error('Expected the accountable Ops fixture');
  expect(await state.access.getWorkplaceDeviceInventory(state.opsOwner, { assetReference })).toEqual({
    ok: true,
    value: {
      assetReference,
      custody: { kind: 'assigned', principalId: state.contractor.principal.id },
      disposition: 'in_use',
      handoff: {
        handoffReference: state.handoffReference,
        serialNumber: state.serialNumber,
        reportedAt: state.handedOffAt,
        reportedBy: state.fulfiller?.principal.id,
        status: 'awaiting_acknowledgement',
      },
    },
  });
});

Then('the assignment does not show the equipment handoff as complete', async ({ workforceScenario }) => {
  const state = stateFor(workforceScenario);
  if (!state.opsOwner) throw new Error('Expected the accountable Ops fixture');
  const inventory = await state.access.getWorkplaceDeviceInventory(state.opsOwner, { assetReference });
  expect(inventory).toMatchObject({ ok: true, value: { handoff: { status: 'awaiting_acknowledgement' } } });
  if (inventory.ok) expect(inventory.value).not.toHaveProperty('handoff.completedAt');
});
