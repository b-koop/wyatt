import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkplaceDeviceInventory } from '@wyatt/access';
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
  acknowledgedAt?: Date;
  contractorReadback?: WorkplaceDeviceInventory;
  disputeReportedAt?: Date;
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
      supportOwnerPrincipalId: state.opsOwner.principal.id,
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
      supportOwnerPrincipalId: state.opsOwner.principal.id,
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

Given('Jordan\'s persisted handoff reference {string} identifies that assignment and serial {string}', async ({ workforceScenario }, reference: string, serialNumber: string) => {
  const state = stateFor(workforceScenario);
  if (!state.fulfiller) state.fulfiller = permitted(state.administrator, 'access.workplace_device.handoff.report');
  state.handoffReference = reference;
  state.serialNumber = serialNumber;
  state.handedOffAt = new Date(state.fulfiller.now);
  expect(await state.access.reportWorkplaceDeviceHandoff(state.fulfiller, { assetReference, handoffReference: reference, serialNumber }))
    .toEqual({ ok: true, value: true });
});

Given('Riley has signed out after the handoff was reported', async ({ workforceScenario }) => {
  const state = stateFor(workforceScenario);
  if (!state.contractor) throw new Error('Expected Riley to be assigned to the laptop');
  state.contractor = { ...state.contractor, principal: { ...state.contractor.principal } };
});

When('Riley signs in afresh and finds the same assignment without redeeming the invitation again', async ({ workforceScenario }) => {
  const state = stateFor(workforceScenario);
  if (!state.contractor) throw new Error('Expected Riley to have an authenticated assignment');
  state.contractor = { ...state.contractor, principal: { ...state.contractor.principal } };
  const result = await state.access.getOwnWorkplaceDeviceInventory(state.contractor, { assetReference });
  expect(result).toMatchObject({
    ok: true,
    value: { assetReference, handoff: { handoffReference: state.handoffReference, serialNumber: state.serialNumber } },
  });
  if (result.ok) state.contractorReadback = result.value;
});

When('Riley separately acknowledges receipt of laptop serial {string}', async ({ workforceScenario }, serialNumber: string) => {
  const state = stateFor(workforceScenario);
  if (!state.contractor || !state.handedOffAt) throw new Error('Expected a persisted handoff before acknowledgement');
  const acknowledgedAt = new Date(state.handedOffAt.getTime() + 60_000);
  const contractor = { ...state.contractor, now: acknowledgedAt };
  expect(await state.access.acknowledgeOwnWorkplaceDeviceHandoff(state.fulfiller!, { assetReference, serialNumber }))
    .toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await state.access.acknowledgeOwnWorkplaceDeviceHandoff(contractor, { assetReference, serialNumber: 'WYATT-TEST-WRONG' }))
    .toEqual({ ok: false, error: { code: 'conflict' } });
  const input = { assetReference, serialNumber };
  expect(await state.access.acknowledgeOwnWorkplaceDeviceHandoff(contractor, input)).toEqual({ ok: true, value: true });
  expect(await state.access.acknowledgeOwnWorkplaceDeviceHandoff(contractor, input)).toEqual({ ok: true, value: true });
  state.acknowledgedAt = acknowledgedAt;
  state.contractor = contractor;
});

When('Riley and the already-authorized Ops coordinator each sign out and sign in afresh to review the assignment', async ({ workforceScenario }) => {
  const state = stateFor(workforceScenario);
  if (!state.contractor || !state.opsOwner) throw new Error('Expected Riley and the Ops coordinator');
  const now = state.acknowledgedAt ?? state.contractor.now;
  state.contractor = { ...state.contractor, principal: { ...state.contractor.principal }, now };
  state.opsOwner = { ...state.opsOwner, principal: { ...state.opsOwner.principal }, now };
  expect(await state.access.getOwnWorkplaceDeviceInventory(state.contractor, { assetReference })).toMatchObject({
    ok: true, value: { handoff: { handoffReference: state.handoffReference, status: 'acknowledged' } },
  });
  expect(await state.access.getWorkplaceDeviceInventory(state.opsOwner, { assetReference })).toMatchObject({
    ok: true, value: { handoff: { handoffReference: state.handoffReference, status: 'acknowledged' } },
  });
});

Then('both can identify the matching handoff reference and Riley\'s separate acknowledgement on assignment {string}', async ({ workforceScenario }, reference: string) => {
  const state = stateFor(workforceScenario);
  expect(reference).toBe(assetReference);
  expect(state.contractorReadback?.handoff?.handoffReference).toBe(state.handoffReference);
  expect(await state.access.getOwnWorkplaceDeviceInventory(state.contractor!, { assetReference })).toMatchObject({
    ok: true, value: { assetReference, handoff: { handoffReference: state.handoffReference, status: 'acknowledged' } },
  });
  expect(await state.access.getWorkplaceDeviceInventory(state.opsOwner!, { assetReference })).toMatchObject({
    ok: true, value: { handoff: { handoffReference: state.handoffReference, status: 'acknowledged' } },
  });
});

Then('the acknowledgement identifies Riley and when Riley acknowledged receipt', async ({ workforceScenario }) => {
  const state = stateFor(workforceScenario);
  expect(await state.access.getOwnWorkplaceDeviceInventory(state.contractor!, { assetReference })).toMatchObject({
    ok: true, value: { handoff: { acknowledgedBy: state.contractor!.principal.id, acknowledgedAt: state.acknowledgedAt } },
  });
});

Then('the history distinguishes Jordan\'s reported handoff from Riley\'s acknowledgement', async ({ workforceScenario }) => {
  const state = stateFor(workforceScenario);
  const handoff = await state.access.getOwnWorkplaceDeviceInventory(state.contractor!, { assetReference });
  expect(handoff).toMatchObject({ ok: true, value: { handoff: {
    reportedBy: state.fulfiller?.principal.id, acknowledgedBy: state.contractor!.principal.id,
  } } });
  expect(state.fulfiller?.principal.id).not.toBe(state.contractor?.principal.id);
});

Then('the record identifies Riley as the acknowledged custodian of that laptop', async ({ workforceScenario }) => {
  const state = stateFor(workforceScenario);
  expect(await state.access.getOwnWorkplaceDeviceInventory(state.contractor!, { assetReference })).toMatchObject({
    ok: true,
    value: { custody: { kind: 'assigned', principalId: state.contractor!.principal.id }, custodyConfirmedAt: state.acknowledgedAt },
  });
});

Then('matching evidence is available for reconciliation without deciding who may close the checklist entry', async ({ workforceScenario }) => {
  const state = stateFor(workforceScenario);
  expect(await state.access.getWorkplaceDeviceInventory(state.opsOwner!, { assetReference })).toMatchObject({
    ok: true, value: { handoff: { status: 'acknowledged', handoffReference: state.handoffReference } },
  });
});

Given('Jordan has reported handoff {string} of serial {string}', async ({ workforceScenario }, reference: string, serialNumber: string) => {
  const state = stateFor(workforceScenario);
  if (!state.fulfiller) state.fulfiller = permitted(state.administrator, 'access.workplace_device.handoff.report');
  state.handoffReference = reference;
  state.serialNumber = serialNumber;
  state.handedOffAt = new Date(state.fulfiller.now);
  expect(await state.access.reportWorkplaceDeviceHandoff(state.fulfiller, { assetReference, handoffReference: reference, serialNumber }))
    .toEqual({ ok: true, value: true });
});

Given('{string} is the assignment\'s accountable Ops owner', async ({ workforceScenario }, _name: string) => {
  const state = stateFor(workforceScenario);
  if (!state.opsOwner) throw new Error('Expected one accountable Ops owner on the assignment');
  expect(await state.access.getWorkplaceDeviceInventory(state.opsOwner, { assetReference })).toMatchObject({
    ok: true, value: { supportOwnerPrincipalId: state.opsOwner.principal.id },
  });
});

When(/^Riley reports (.+) against that assignment$/, async ({ workforceScenario }, discrepancy: string) => {
  const state = stateFor(workforceScenario);
  if (!state.contractor || !state.handedOffAt) throw new Error('Expected Riley and the reported handoff');
  const reportedAt = new Date(state.handedOffAt.getTime() + 60_000);
  const contractor = { ...state.contractor, now: reportedAt };
  let input: { assetReference: string; kind: 'not_received' | 'serial_mismatch'; reportedSerialNumber?: string };
  const serialMismatch = discrepancy.match(/serial "([^"]+)" instead/);
  if (serialMismatch) {
    input = { assetReference, kind: 'serial_mismatch', reportedSerialNumber: serialMismatch[1] };
    expect(await state.access.reportOwnWorkplaceDeviceHandoffDiscrepancy(contractor, {
      assetReference, kind: 'serial_mismatch', reportedSerialNumber: state.serialNumber,
    })).toEqual({ ok: false, error: { code: 'conflict' } });
  } else {
    input = { assetReference, kind: 'not_received' };
    expect(await state.access.reportOwnWorkplaceDeviceHandoffDiscrepancy(contractor, {
      assetReference, kind: 'not_received', reportedSerialNumber: 'WYATT-TEST-002',
    })).toEqual({ ok: false, error: { code: 'invalid_input' } });
  }
  expect(await state.access.reportOwnWorkplaceDeviceHandoffDiscrepancy(state.fulfiller!, input))
    .toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await state.access.reportOwnWorkplaceDeviceHandoffDiscrepancy(contractor, input)).toEqual({ ok: true, value: true });
  state.contractor = contractor;
  state.disputeReportedAt = reportedAt;
});

When('Riley and the already-authorized Ops coordinator each sign out and sign in afresh', async ({ workforceScenario }) => {
  const state = stateFor(workforceScenario);
  if (!state.contractor || !state.opsOwner) throw new Error('Expected Riley and the Ops coordinator');
  const now = state.disputeReportedAt ?? state.contractor.now;
  state.contractor = { ...state.contractor, principal: { ...state.contractor.principal }, now };
  state.opsOwner = { ...state.opsOwner, principal: { ...state.opsOwner.principal }, now };
  expect(await state.access.getOwnWorkplaceDeviceInventory(state.contractor, { assetReference })).toMatchObject({ ok: true });
  expect(await state.access.getWorkplaceDeviceInventory(state.opsOwner, { assetReference })).toMatchObject({ ok: true });
});

Then('the same assignment retains Jordan\'s report and Riley\'s conflicting report with their actors and times', async ({ workforceScenario }) => {
  const state = stateFor(workforceScenario);
  expect(await state.access.getWorkplaceDeviceInventory(state.opsOwner!, { assetReference })).toMatchObject({
    ok: true,
    value: { handoff: {
      handoffReference: state.handoffReference, reportedBy: state.fulfiller?.principal.id, reportedAt: state.handedOffAt,
      discrepancy: { reportedBy: state.contractor?.principal.id, reportedAt: state.disputeReportedAt },
    } },
  });
});

Then('the assignment remains unresolved and does not show the handoff as complete', async ({ workforceScenario }) => {
  const state = stateFor(workforceScenario);
  expect(await state.access.getWorkplaceDeviceInventory(state.opsOwner!, { assetReference })).toMatchObject({
    ok: true, value: { handoff: { status: 'disputed' } },
  });
  const result = await state.access.getWorkplaceDeviceInventory(state.opsOwner!, { assetReference });
  if (result.ok) expect(result.value).not.toHaveProperty('handoff.completedAt');
});

Then('the recorded custody claim remains disputed rather than presenting Riley as a confirmed custodian', async ({ workforceScenario }) => {
  const state = stateFor(workforceScenario);
  const result = await state.access.getWorkplaceDeviceInventory(state.opsOwner!, { assetReference });
  expect(result).toMatchObject({ ok: true, value: { handoff: { status: 'disputed' } } });
  if (result.ok) expect(result.value).not.toHaveProperty('custodyConfirmedAt');
});

Then('the assignment names {string} as accountable for investigating the discrepancy', async ({ workforceScenario }, _name: string) => {
  const state = stateFor(workforceScenario);
  expect(await state.access.getWorkplaceDeviceInventory(state.opsOwner!, { assetReference })).toMatchObject({
    ok: true, value: { supportOwnerPrincipalId: state.opsOwner?.principal.id, handoff: { status: 'disputed' } },
  });
});

Then('Riley sees that Ops owns the next action and how to contact Morgan', async ({ workforceScenario }) => {
  const state = stateFor(workforceScenario);
  expect(await state.access.getOwnWorkplaceDeviceInventory(state.contractor!, { assetReference })).toMatchObject({
    ok: true, value: { supportOwnerPrincipalId: state.opsOwner?.principal.id, handoff: { status: 'disputed' } },
  });
});

Then('the discrepancy does not create a second contractor to-do while Ops owns its resolution', async ({ workforceScenario }) => {
  // The repo has no contractor to-do read model; this synthetic check covers the
  // durable single assignment owner only. The draft's task-list assertion remains open.
  const state = stateFor(workforceScenario);
  const assignment = await state.access.getWorkplaceDeviceInventory(state.opsOwner!, { assetReference });
  expect(assignment).toMatchObject({ ok: true, value: { supportOwnerPrincipalId: state.opsOwner?.principal.id } });
  if (assignment.ok && assignment.value.custody.kind === 'assigned') {
    expect(assignment.value.custody.principalId).toBe(state.contractor?.principal.id);
  }
});

Then('the conflicting reports remain available for reconciliation without overwriting either account', async ({ workforceScenario }) => {
  const state = stateFor(workforceScenario);
  expect(await state.access.getWorkplaceDeviceInventory(state.opsOwner!, { assetReference })).toMatchObject({
    ok: true, value: { handoff: {
      handoffReference: state.handoffReference,
      reportedBy: state.fulfiller?.principal.id,
      discrepancy: { reportedBy: state.contractor?.principal.id },
    } },
  });
});
