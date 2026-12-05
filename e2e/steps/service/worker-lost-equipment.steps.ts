import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const assetReference = 'Assigned project laptop';
const entitlement = 'Project workspace';
const supportOwnerPrincipalId = randomUUID();
const categories = ['Project contact information'];
type Access = Awaited<ReturnType<WorkforceScenario['prepareJoinerAccess']>>['access'];
type Reporter = { access: Access; administrator: ExecutionContext; worker: ExecutionContext };
const reports = new WeakMap<WorkforceScenario, Reporter & { incidentId?: string }>();

function reportFor(scenario: WorkforceScenario) {
  const report = reports.get(scenario);
  if (!report) throw new Error('Expected an assigned device');
  return report;
}

function operator(context: ExecutionContext, permission: string): ExecutionContext {
  return { ...context, principal: { ...context.principal, id: randomUUID() as ExecutionContext['principal']['id'], permissions: [permission] } };
}

async function assignDevice(workforceScenario: WorkforceScenario, fixture: Reporter) {
  const { access, administrator, worker } = fixture;
  const assignedPrincipalId = worker.principal.id;
  expect(await access.registerWorkplaceDevice(operator(administrator, 'access.workplace_device.register'), {
    assetReference, assignedPrincipalId, supportOwnerPrincipalId,
  })).toEqual({ ok: true, value: true });
  expect(await access.authorizeJoinerStart(operator(administrator, 'access.joiner_start.authorize'), {
    joinerPrincipalId: assignedPrincipalId, startsAt: worker.now,
  })).toEqual({ ok: true, value: true });
  const requested = await access.requestJoinerAccess(operator(administrator, 'access.joiner_access.request'), {
    joinerPrincipalId: assignedPrincipalId, entitlement,
  });
  if (!requested.ok) throw new Error('Expected a request for the worker entitlement');
  const requestId = requested.value;
  expect(await access.approveJoinerAccess(operator(administrator, 'access.joiner_access.approve'), { requestId }))
    .toEqual({ ok: true, value: true });
  expect(await access.provisionJoinerAccess(operator(administrator, 'access.joiner_access.provision'), { requestId }))
    .toEqual({ ok: true, value: 'provisioned' });
  reports.set(workforceScenario, fixture);
}

Given('an organizational device is assigned to the contractor', async ({ workforceScenario }) => {
  const { access, administrator, contractor } = await workforceScenario.prepareContractorEngagementAccess();
  await assignDevice(workforceScenario, { access, administrator, worker: contractor });
});

Given('the employee is assigned an organizational device', async ({ workforceScenario }) => {
  const { access, joiner: worker } = await workforceScenario.prepareJoinerAccess();
  const administrator = operator(worker, 'access.workplace_device.register');
  await assignDevice(workforceScenario, { access, administrator, worker });
});

async function reportLoss(workforceScenario: WorkforceScenario) {
  const report = reportFor(workforceScenario);
  const result = await report.access.reportLostWorkplaceDevice(report.worker, { assetReference });
  if (!result.ok) throw new Error('Expected the assignee to report a lost device');
  report.incidentId = result.value;
}

When('the contractor reports that the device is lost', async ({ workforceScenario }) => {
  await reportLoss(workforceScenario);
});

When('the employee reports that the device is lost', async ({ workforceScenario }) => {
  await reportLoss(workforceScenario);
});

async function verifyIncidentStatus(workforceScenario: WorkforceScenario) {
  const { access, administrator, worker, incidentId } = reportFor(workforceScenario);
  if (!incidentId) throw new Error('Expected a reported incident');
  expect(await access.getOwnWorkplaceDeviceIncidentStatus(worker, { incidentId }))
    .toMatchObject({ ok: true, value: { status: 'reported', assetReference } });
  expect(await access.getOwnWorkplaceDeviceIncidentStatus(administrator, { incidentId }))
    .toEqual({ ok: false, error: { code: 'not_found' } });
}

Then('the incident status is visible', async ({ workforceScenario }) => {
  await verifyIncidentStatus(workforceScenario);
});

Then('the incident status is visible to the employee', async ({ workforceScenario }) => {
  await verifyIncidentStatus(workforceScenario);
});

async function verifySupportOwner(workforceScenario: WorkforceScenario) {
  const { access, worker, incidentId } = reportFor(workforceScenario);
  if (!incidentId) throw new Error('Expected a reported incident');
  expect(await access.getOwnWorkplaceDeviceIncidentStatus(worker, { incidentId }))
    .toMatchObject({ ok: true, value: { supportOwnerPrincipalId } });
}

Then('the support owner is visible', async ({ workforceScenario }) => {
  await verifySupportOwner(workforceScenario);
});

Then('a support owner is visible to the employee', async ({ workforceScenario }) => {
  await verifySupportOwner(workforceScenario);
});

Then('the organization can assess exposed access', async ({ workforceScenario }) => {
  const { access, administrator, worker, incidentId } = reportFor(workforceScenario);
  if (!incidentId) throw new Error('Expected a reported incident');
  const assessor = operator(administrator, 'access.workplace_device.assess');
  const input = { incidentId, responseEntitlements: [entitlement], exposedInformationCategories: categories };
  expect(await access.assessWorkplaceDeviceIncident(worker, input)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await access.assessWorkplaceDeviceIncident(assessor, { ...input, responseEntitlements: ['Unassigned payroll'] }))
    .toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await access.assessWorkplaceDeviceIncident(assessor, input)).toEqual({ ok: true, value: true });
  expect(await access.getWorkplaceDeviceIncident(assessor, { incidentId }))
    .toMatchObject({ ok: true, value: { status: 'assessed', responseEntitlements: [entitlement] } });
});

Then('the organization can assess exposed information', async ({ workforceScenario }) => {
  const { access, administrator, worker, incidentId } = reportFor(workforceScenario);
  if (!incidentId) throw new Error('Expected a reported incident');
  const assessor = operator(administrator, 'access.workplace_device.assess');
  expect(await access.getWorkplaceDeviceIncident(assessor, { incidentId }))
    .toMatchObject({ ok: true, value: { exposedInformationCategories: categories } });
  expect(await access.getOwnWorkplaceDeviceIncidentStatus(worker, { incidentId })).toEqual({
    ok: true, value: { incidentId, assetReference, supportOwnerPrincipalId, status: 'assessed' },
  });
  expect(await access.getWorkplaceDeviceIncident({
    ...assessor, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, { incidentId })).toEqual({ ok: false, error: { code: 'not_found' } });
});
