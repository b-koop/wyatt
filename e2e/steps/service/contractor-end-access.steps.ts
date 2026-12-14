import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const entitlement = 'Project workspace';
const reason = 'External system owner has not confirmed credential removal';
type Fixture = Awaited<ReturnType<WorkforceScenario['prepareContractorEngagementAccess']>>;
const engagements = new WeakMap<WorkforceScenario, Fixture & { owner: ExecutionContext; endsAt: Date }>();

function operator(context: ExecutionContext, permission: string): ExecutionContext {
  return { ...context, principal: { ...context.principal, id: randomUUID() as ExecutionContext['principal']['id'], permissions: [permission] } };
}

function engagementFor(scenario: WorkforceScenario) {
  const engagement = engagements.get(scenario);
  if (!engagement) throw new Error('Expected a scheduled engagement end');
  return engagement;
}

async function inventoryFor(scenario: WorkforceScenario) {
  const { access, contractor, owner, endsAt } = engagementFor(scenario);
  const inventory = await access.getWorkerAccessRemovalInventory({ ...owner, now: endsAt }, { workerPrincipalId: contractor.principal.id });
  if (!inventory.ok) throw new Error('Expected the removal inventory');
  return inventory.value;
}

async function prepareEngagementEnd(workforceScenario: WorkforceScenario) {
  const fixture = await workforceScenario.prepareContractorEngagementAccess();
  const { access, administrator, contractor } = fixture;
  const workerPrincipalId = contractor.principal.id;
  const endsAt = new Date(contractor.now.getTime() + 1000);
  expect(await access.approveContractorEngagementScope(operator(administrator, 'access.contractor_engagement.approve_scope'), {
    contractorPrincipalId: workerPrincipalId, entitlement, workPurpose: 'Review project delivery', endsAt,
  })).toMatchObject({ ok: true });
  expect(await access.authorizeJoinerStart(operator(administrator, 'access.joiner_start.authorize'), {
    joinerPrincipalId: workerPrincipalId, startsAt: contractor.now,
  })).toEqual({ ok: true, value: true });
  const request = await access.requestJoinerAccess(operator(administrator, 'access.joiner_access.request'), {
    joinerPrincipalId: workerPrincipalId, entitlement,
  });
  if (!request.ok) throw new Error('Expected the initial entitlement request');
  expect(await access.approveJoinerAccess(operator(administrator, 'access.joiner_access.approve'), { requestId: request.value }))
    .toEqual({ ok: true, value: true });
  expect(await access.provisionJoinerAccess(operator(administrator, 'access.joiner_access.provision'), { requestId: request.value }))
    .toEqual({ ok: true, value: 'provisioned' });
  expect(await access.recordWorkerAccessSeparation(operator(administrator, 'access.worker_separation.record'), {
    workerPrincipalId, effectiveAt: endsAt,
  })).toEqual({ ok: true, value: true });
  expect(await access.listOwnJoinerEntitlements(contractor, {})).toEqual({ ok: true, value: [entitlement] });
  expect(await access.listOwnJoinerEntitlements({ ...contractor, now: endsAt }, {})).toEqual({ ok: true, value: [] });
  engagements.set(workforceScenario, { ...fixture, owner: operator(administrator, 'access.worker_separation.process'), endsAt });
}

Given('the engagement end date has taken effect', async ({ workforceScenario }) => {
  await prepareEngagementEnd(workforceScenario);
});

When('the access owner processes the end event', async ({ workforceScenario }) => {
  const { access, contractor, owner, endsAt } = engagementFor(workforceScenario);
  const input = { workerPrincipalId: contractor.principal.id, credentials: 'delayed' as const, reason };
  expect(await access.processWorkerAccessSeparation(owner, input)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await access.processWorkerAccessSeparation({ ...contractor, now: endsAt }, input))
    .toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await access.processWorkerAccessSeparation({ ...owner, now: endsAt }, input)).toEqual({ ok: true, value: true });
});

Then('the status of all contractor access is visible for removal', async ({ workforceScenario }) => {
  const { access, contractor, owner, endsAt } = engagementFor(workforceScenario);
  const input = { workerPrincipalId: contractor.principal.id };
  expect(await access.getWorkerAccessRemovalInventory({ ...contractor, now: endsAt }, input))
    .toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await access.getWorkerAccessRemovalInventory({
    ...owner, now: endsAt, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, input)).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await inventoryFor(workforceScenario)).toMatchObject({
    accountStatus: 'disabled_in_access_service', assignments: [{ entitlement, status: 'released', effectiveAt: endsAt }],
  });
});

Then('any delayed removal has an owner', async ({ workforceScenario }) => {
  const { owner } = engagementFor(workforceScenario);
  expect((await inventoryFor(workforceScenario)).credentialRemoval).toMatchObject({ responsiblePrincipalId: owner.principal.id });
});

Then('the reason is visible', async ({ workforceScenario }) => {
  expect((await inventoryFor(workforceScenario)).credentialRemoval).toMatchObject({ reason });
});

Then('the unresolved status is visible', async ({ workforceScenario }) => {
  const { access, contractor, owner, endsAt } = engagementFor(workforceScenario);
  expect((await inventoryFor(workforceScenario)).credentialRemoval.status).toBe('delayed');
  const confirmationReference = 'External system confirmation';
  const now = new Date(endsAt.getTime() + 1000);
  const input = { workerPrincipalId: contractor.principal.id };
  expect(await access.processWorkerAccessSeparation({ ...owner, now }, {
    ...input, credentials: 'removed', confirmationReference,
  })).toEqual({ ok: true, value: true });
  expect(await access.getWorkerAccessRemovalInventory({ ...owner, now }, input)).toMatchObject({
    ok: true, value: { credentialRemoval: { status: 'removed', confirmationReference } },
  });
});


Given("a contractor's engagement has ended", async ({ workforceScenario }) => {
  await prepareEngagementEnd(workforceScenario);
  const { access, contractor, owner, endsAt } = engagementFor(workforceScenario);
  expect(await access.processWorkerAccessSeparation({ ...owner, now: endsAt }, {
    workerPrincipalId: contractor.principal.id, credentials: 'delayed', reason,
  })).toEqual({ ok: true, value: true });
});

When("the responsible administrator reviews the contractor's organization access", async ({ workforceScenario }) => {
  const { access, contractor, owner, endsAt } = engagementFor(workforceScenario);
  const input = { workerPrincipalId: contractor.principal.id };
  expect(await access.getWorkerAccessRemovalInventory({ ...contractor, now: endsAt }, input))
    .toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await access.getWorkerAccessRemovalInventory({
    ...owner, now: endsAt, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, input)).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await inventoryFor(workforceScenario)).toMatchObject({ workerPrincipalId: contractor.principal.id });
});

Then('the administrator can identify access that requires removal or retention', async ({ workforceScenario }) => {
  const { contractor, owner, endsAt } = engagementFor(workforceScenario);
  expect(await inventoryFor(workforceScenario)).toEqual({
    workerPrincipalId: contractor.principal.id, accountStatus: 'disabled_in_access_service',
    assignments: [{ entitlement, status: 'released', effectiveAt: endsAt }],
    credentialRemoval: { status: 'delayed', reason, responsiblePrincipalId: owner.principal.id },
  });
});
