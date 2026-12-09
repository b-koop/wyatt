import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { ProjectsScenario } from '../../support/projects-scenario';
import { Given, When, Then } from '../../support/fixtures';

const assets = new WeakMap<ProjectsScenario, {
  projects: Awaited<ReturnType<ProjectsScenario['prepareAccounts']>>['projects'];
  operations: ExecutionContext;
  team: ExecutionContext;
  planId: string;
  lead: ExecutionContext;
  governance: ExecutionContext;
  nextCustodianId: string;
  workflow: Awaited<ReturnType<ProjectsScenario['prepareAccounts']>>['workflow'];
  assetId: string;
}>();
const name = 'Portable network tester';
const intendedUse = 'Verify the support desk network';
const reviewDate = '2026-01-29';

function assetFor(scenario: ProjectsScenario) {
  const asset = assets.get(scenario);
  if (!asset) throw new Error('Expected an available project asset');
  return asset;
}

async function prepareAsset(projectsScenario: ProjectsScenario, configureAlternative = false) {
  const { projects, workflow, lead, approver, administrator } = await projectsScenario.prepareAccounts();
  const operations: ExecutionContext = {
    ...lead, principal: { ...lead.principal, permissions: ['projects.asset.manage'] },
  };
  const team: ExecutionContext = {
    ...approver, principal: { ...approver.principal, permissions: ['projects.asset.read'] },
  };
  const assetId = randomUUID();
  const planId = randomUUID();
  expect(await projects.registerProjectAsset(operations, { assetId, name, supportedUses: [intendedUse] }))
    .toEqual({ ok: true, value: true });
  expect(await projects.getProjectAsset(team, { assetId }))
    .toMatchObject({ ok: true, value: { assetId, name, status: 'available', assignment: null } });

  const action = 'projects.plan.approve';
  const group = await workflow.configureApprovalGroup(administrator, {
    name: 'Asset project approvers', approverPrincipalIds: [approver.principal.id],
  });
  if (!group.ok) throw new Error('Expected a project approval group');
  expect(await workflow.configureApprovalPolicy(administrator, {
    action, expression: { allOf: [{ groupId: group.value.id, mode: 'oneOf' }] },
  })).toMatchObject({ ok: true });
  if (configureAlternative) {
    expect(await workflow.configureApprovalPolicy(administrator, {
      action: 'projects.asset_alternative.approve',
      expression: { allOf: [{ groupId: group.value.id, mode: 'oneOf' }] },
    })).toMatchObject({ ok: true });
  }
  expect(await projects.submitProjectPlan(lead, {
    planId, outcome: 'Open the support desk', deliverables: ['Operational support desk'],
    ownerPrincipalId: lead.principal.id, milestones: [{ name: 'Network verified', targetDate: reviewDate }],
    resourceNeeds: [name], costEstimate: { amountMinor: 500_000, currency: 'USD' }, assumptions: [],
  })).toMatchObject({ ok: true });
  const requests = await workflow.listApprovalRequestsForSubject(approver, { action, subjectId: planId });
  if (!requests.ok || !requests.value[0]) throw new Error('Expected a project plan request');
  const approvedAt = new Date('2026-01-21T00:00:00Z');
  expect(await workflow.decideApprovalRequest({ ...approver, now: approvedAt }, {
    requestId: requests.value[0].id, decision: 'approved', reason: 'Support desk scope agreed',
  })).toMatchObject({ ok: true });
  await projectsScenario.applyApprovalDecision(planId, approvedAt);
  assets.set(projectsScenario, {
    projects, workflow, operations: { ...operations, now: approvedAt }, team: { ...team, now: approvedAt },
    lead: { ...lead, now: approvedAt }, governance: { ...approver, now: approvedAt }, planId, assetId,
    nextCustodianId: administrator.principal.id,
  });
}

Given('an asset is recorded as available', async ({ projectsScenario }) => prepareAsset(projectsScenario));

Given('the asset is suitable for a project task', async ({ projectsScenario }) => {
  const { projects, team, assetId } = assetFor(projectsScenario);
  expect(await projects.getProjectAsset(team, { assetId }))
    .toMatchObject({ ok: true, value: { supportedUses: [intendedUse] } });
});

When('the operations owner assigns the asset to that task', async ({ projectsScenario }) => {
  const { projects, operations, team, assetId, planId } = assetFor(projectsScenario);
  const assignment = { assetId, planId, taskIndex: 0, custodianPrincipalId: team.principal.id, intendedUse, reviewDate };
  expect(await projects.assignProjectAsset(team, assignment)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await projects.assignProjectAsset(operations, { ...assignment, intendedUse: 'Lift equipment' }))
    .toMatchObject({ ok: false, error: { code: 'conflict' } });
  expect(await Promise.all([projects.assignProjectAsset(operations, assignment), projects.assignProjectAsset(operations, assignment)]))
    .toEqual([{ ok: true, value: true }, { ok: true, value: true }]);
  expect(await projects.assignProjectAsset({ ...operations, now: new Date('2026-01-30T00:00:00Z') }, assignment))
    .toEqual({ ok: true, value: true });
  expect(await projects.assignProjectAsset(operations, { ...assignment, reviewDate: '2026-01-30' }))
    .toEqual({ ok: false, error: { code: 'conflict' } });
});

Then('the project team can see the asset, custodian, intended use', async ({ projectsScenario }) => {
  const { projects, team, assetId, planId } = assetFor(projectsScenario);
  expect(await projects.getProjectAsset(team, { assetId })).toMatchObject({
    ok: true, value: { assetId, name, assignment: { planId, taskIndex: 0, custodianPrincipalId: team.principal.id, intendedUse } },
  });
  expect(await projects.getProjectAsset({
    ...team, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, { assetId })).toEqual({ ok: false, error: { code: 'not_found' } });
});

Then('the team can see the planned return or review date', async ({ projectsScenario }) => {
  const { projects, team, assetId } = assetFor(projectsScenario);
  expect(await projects.getProjectAsset(team, { assetId }))
    .toMatchObject({ ok: true, value: { assignment: { reviewDate } } });
});

Then('the asset record shows its project assignment', async ({ projectsScenario }) => {
  const { projects, operations, assetId, planId } = assetFor(projectsScenario);
  expect(await projects.getProjectAsset(operations, { assetId }))
    .toMatchObject({ ok: true, value: { status: 'assigned', assignment: { planId } } });
});

Given('an assigned asset must move from one project custodian to another', async ({ projectsScenario }) => {
  await prepareAsset(projectsScenario);
  const { projects, operations, team, assetId, planId } = assetFor(projectsScenario);
  expect(await projects.assignProjectAsset(operations, {
    assetId, planId, taskIndex: 0, custodianPrincipalId: team.principal.id, intendedUse, reviewDate,
  })).toEqual({ ok: true, value: true });
});

When('the operations owner records the handoff', async ({ projectsScenario }) => {
  const { projects, operations, team, assetId, nextCustodianId } = assetFor(projectsScenario);
  const handoffAt = new Date(operations.now.getTime() + 60_000);
  expect(await projects.transferProjectAsset(team, { assetId, nextCustodianPrincipalId: nextCustodianId }))
    .toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await projects.transferProjectAsset({ ...operations, now: handoffAt }, { assetId, nextCustodianPrincipalId: nextCustodianId }))
    .toEqual({ ok: true, value: true });
  expect(await projects.transferProjectAsset({ ...operations, now: handoffAt }, { assetId, nextCustodianPrincipalId: nextCustodianId }))
    .toEqual({ ok: true, value: true });
});

Then('the current custodian is visible', async ({ projectsScenario }) => {
  const { projects, team, assetId, nextCustodianId, operations } = assetFor(projectsScenario);
  const handoffAt = new Date(operations.now.getTime() + 60_000);
  expect(await projects.getProjectAsset(team, { assetId }))
    .toMatchObject({ ok: true, value: { assignment: { custodianPrincipalId: team.principal.id } } });
  expect(await projects.getProjectAsset({ ...team, now: handoffAt }, { assetId }))
    .toMatchObject({ ok: true, value: { assignment: { custodianPrincipalId: nextCustodianId } } });
});

Then('the handoff date is visible in the asset history', async ({ projectsScenario }) => {
  const { projects, operations, assetId, team, nextCustodianId } = assetFor(projectsScenario);
  const handoffAt = new Date(operations.now.getTime() + 60_000);
  expect(await projects.getProjectAssetHandoffHistory({ ...operations, now: handoffAt }, { assetId }))
    .toMatchObject({ ok: true, value: [{
      assetId, previousCustodianPrincipalId: team.principal.id, nextCustodianPrincipalId: nextCustodianId,
      handedOffAt: handoffAt, recordedBy: operations.principal.id,
    }] });
});

Then('the prior custodian is no longer shown as the current custodian', async ({ projectsScenario }) => {
  const { projects, operations, team, assetId, nextCustodianId } = assetFor(projectsScenario);
  const current = await projects.getProjectAsset({ ...team, now: new Date(operations.now.getTime() + 60_000) }, { assetId });
  expect(current).toMatchObject({ ok: true, value: { assignment: { custodianPrincipalId: nextCustodianId } } });
  if (current.ok) expect(current.value.assignment?.custodianPrincipalId).not.toBe(team.principal.id);
});

const maintenanceAssets = new WeakMap<ProjectsScenario, string>();
const requestedPeriod = { from: '2026-01-24', through: '2026-01-27' };

function maintenanceAssetFor(scenario: ProjectsScenario) {
  const id = maintenanceAssets.get(scenario);
  if (!id) throw new Error('Expected an asset scheduled for maintenance');
  return id;
}

Given('a required asset is unavailable because it is already assigned or under maintenance', async ({ projectsScenario }) => {
  await prepareAsset(projectsScenario, true);
  const { projects, operations, team, assetId, planId } = assetFor(projectsScenario);
  const maintenanceAssetId = randomUUID();
  expect(await projects.registerProjectAsset(operations, {
    assetId: maintenanceAssetId, name: 'Spare network tester', supportedUses: [intendedUse],
  })).toEqual({ ok: true, value: true });
  expect(await projects.assignProjectAsset(operations, {
    assetId, planId, taskIndex: 0, custodianPrincipalId: team.principal.id, intendedUse, reviewDate,
  })).toEqual({ ok: true, value: true });
  expect(await projects.recordProjectAssetMaintenance(operations, {
    assetId: maintenanceAssetId, from: '2026-01-26', through: '2026-01-28', reason: 'Calibration required',
  })).toEqual({ ok: true, value: true });
  maintenanceAssets.set(projectsScenario, maintenanceAssetId);
});

When('the operations owner reviews the project asset request', async ({ projectsScenario }) => {
  const { projects, operations, assetId, planId, team } = assetFor(projectsScenario);
  const maintenanceAssetId = maintenanceAssetFor(projectsScenario);
  expect(await projects.reviewProjectAssetAvailability(operations, { assetId, planId, ...requestedPeriod }))
    .toMatchObject({ ok: true, value: { available: false, constraint: { kind: 'assigned' } } });
  expect(await projects.reviewProjectAssetAvailability(operations, {
    assetId: maintenanceAssetId, planId, ...requestedPeriod,
  })).toMatchObject({ ok: true, value: { available: false, constraint: { kind: 'maintenance' } } });
  expect(await projects.assignProjectAsset(operations, {
    assetId: maintenanceAssetId, planId, taskIndex: 0, custodianPrincipalId: team.principal.id, intendedUse, reviewDate,
  })).toMatchObject({ ok: false, error: { code: 'conflict' } });
});

Then('the asset is not represented as available for the requested period', async ({ projectsScenario }) => {
  const { projects, operations, planId } = assetFor(projectsScenario);
  const assetId = maintenanceAssetFor(projectsScenario);
  expect(await projects.reviewProjectAssetAvailability(operations, { assetId, planId, from: '2026-01-28', through: '2026-01-28' }))
    .toMatchObject({ ok: true, value: { available: false, constraint: { kind: 'maintenance' } } });
  expect(await projects.reviewProjectAssetAvailability(operations, { assetId, planId, from: '2026-01-29', through: '2026-01-29' }))
    .toMatchObject({ ok: true, value: { available: true, constraint: null } });
});

Then('the project lead can see the constraint', async ({ projectsScenario }) => {
  const { projects, lead, planId, assetId } = assetFor(projectsScenario);
  expect(await projects.reviewProjectAssetAvailability(lead, { assetId, planId, ...requestedPeriod }))
    .toMatchObject({ ok: true, value: { constraint: { kind: 'assigned', planId } } });
  expect(await projects.reviewProjectAssetAvailability(lead, { assetId: maintenanceAssetFor(projectsScenario), planId, ...requestedPeriod }))
    .toMatchObject({ ok: true, value: { constraint: { kind: 'maintenance', reason: 'Calibration required', from: '2026-01-26', through: '2026-01-28' } } });
});

Then('the project lead can request an approved substitute or schedule change', async ({ projectsScenario }) => {
  const { projects, lead, operations, governance, workflow, planId } = assetFor(projectsScenario);
  const assetId = maintenanceAssetFor(projectsScenario);
  const substituteAssetId = randomUUID();
  expect(await projects.registerProjectAsset(operations, { assetId: substituteAssetId, name: 'Backup tester', supportedUses: [intendedUse] }))
    .toMatchObject({ ok: true });
  for (const alternative of [
    { kind: 'substitute', substituteAssetId },
    { kind: 'schedule_change', revisedFrom: '2026-01-29', revisedThrough: '2026-01-30' },
  ] as const) {
    const alternativeId = randomUUID();
    const request = { alternativeId, assetId, planId, ...requestedPeriod, ...alternative, reason: 'Testing is needed before opening' };
    expect(await projects.requestProjectAssetAlternative(lead, request)).toEqual({ ok: true, value: true });
    expect(await projects.requestProjectAssetAlternative(lead, request)).toEqual({ ok: true, value: true });
    expect(await workflow.listApprovalRequestsForSubject(governance, {
      action: 'projects.asset_alternative.approve', subjectId: alternativeId,
    })).toMatchObject({ ok: true, value: [{ approverPrincipalId: governance.principal.id, actionable: true }] });
    expect(await projects.getProjectAssetAlternative(lead, { alternativeId }))
      .toMatchObject({ ok: true, value: { ...request, status: 'pending_approval' } });
  }
  expect(await projects.getProjectAsset(operations, { assetId: substituteAssetId }))
    .toMatchObject({ ok: true, value: { status: 'available', assignment: null } });
});
