import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const assetReference = 'Laptop IT-904';
const relevantAccess = 'Remote work gateway';
type Incident = Awaited<ReturnType<WorkforceScenario['prepareJoinerAccess']>> & { incidentId: string; administrator: ExecutionContext };
const incidents = new WeakMap<object, Incident>();

function operator(context: ExecutionContext, permission: string): ExecutionContext {
  return { ...context, principal: { ...context.principal, id: randomUUID() as ExecutionContext['principal']['id'], permissions: [permission] } };
}

function incidentFor(scenario: object) {
  const incident = incidents.get(scenario);
  if (!incident) throw new Error('Expected a reported device incident');
  return incident;
}

Given('a worker reports a lost organizational device', async ({ workforceScenario }) => {
  const { access, joiner } = await workforceScenario.prepareJoinerAccess();
  expect(await access.authorizeJoinerStart(operator(joiner, 'access.joiner_start.authorize'), {
    joinerPrincipalId: joiner.principal.id, startsAt: joiner.now,
  })).toEqual({ ok: true, value: true });
  const requester = operator(joiner, 'access.joiner_access.request');
  const approver = operator(joiner, 'access.joiner_access.approve');
  const provisioner = operator(joiner, 'access.joiner_access.provision');
  for (const entitlement of [relevantAccess, 'Office printer access']) {
    const request = await access.requestJoinerAccess(requester, { joinerPrincipalId: joiner.principal.id, entitlement });
    if (!request.ok) throw new Error('Expected an access request');
    expect(await access.approveJoinerAccess(approver, { requestId: request.value })).toEqual({ ok: true, value: true });
    expect(await access.provisionJoinerAccess(provisioner, { requestId: request.value })).toEqual({ ok: true, value: 'provisioned' });
  }
  expect(await access.registerWorkplaceDevice(operator(joiner, 'access.workplace_device.register'), {
    assetReference, assignedPrincipalId: joiner.principal.id,
  })).toEqual({ ok: true, value: true });
  expect(await access.reportLostWorkplaceDevice(requester, { assetReference })).toEqual({ ok: false, error: { code: 'not_found' } });
  const incident = await access.reportLostWorkplaceDevice(joiner, { assetReference });
  if (!incident.ok) throw new Error('Expected a reported device incident');
  expect(await access.getOwnWorkplaceDeviceIncidentStatus(joiner, { incidentId: incident.value })).toMatchObject({
    ok: true, value: { status: 'reported' },
  });
  incidents.set(workforceScenario, { access, joiner, incidentId: incident.value, administrator: operator(joiner, 'access.workplace_device.assess') });
});

When('the administrator assesses the incident', async ({ workforceScenario }) => {
  const { access, administrator, joiner, incidentId } = incidentFor(workforceScenario);
  expect(await access.assessWorkplaceDeviceIncident(joiner, { incidentId, responseEntitlements: [relevantAccess] }))
    .toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await access.assessWorkplaceDeviceIncident(administrator, { incidentId, responseEntitlements: ['Unassigned database access'] }))
    .toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await access.assessWorkplaceDeviceIncident(administrator, { incidentId, responseEntitlements: [relevantAccess] }))
    .toEqual({ ok: true, value: true });
});

Then('the incident record identifies affected equipment', async ({ workforceScenario }) => {
  const { access, administrator, incidentId } = incidentFor(workforceScenario);
  expect(await access.getWorkplaceDeviceIncident(administrator, { incidentId })).toMatchObject({
    ok: true, value: { incidentId, assetReference },
  });
});

Then('the record identifies access relevant to response', async ({ workforceScenario }) => {
  const { access, administrator, incidentId } = incidentFor(workforceScenario);
  expect(await access.getWorkplaceDeviceIncident(administrator, { incidentId })).toEqual({
    ok: true, value: { incidentId, assetReference, status: 'assessed', responseEntitlements: [relevantAccess] },
  });
  expect(await access.getWorkplaceDeviceIncident({
    ...administrator, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, { incidentId })).toEqual({ ok: false, error: { code: 'not_found' } });
});

Then('the worker can see the incident status', async ({ workforceScenario }) => {
  const { access, joiner, administrator, incidentId } = incidentFor(workforceScenario);
  expect(await access.getOwnWorkplaceDeviceIncidentStatus(joiner, { incidentId })).toEqual({
    ok: true, value: { incidentId, assetReference, status: 'assessed' },
  });
  expect(await access.getOwnWorkplaceDeviceIncidentStatus(administrator, { incidentId })).toEqual({
    ok: false, error: { code: 'not_found' },
  });
});
