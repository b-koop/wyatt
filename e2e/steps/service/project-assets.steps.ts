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

Given('an asset is recorded as available', async ({ projectsScenario }) => {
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
  assets.set(projectsScenario, { projects, operations: { ...operations, now: approvedAt }, team: { ...team, now: approvedAt }, planId, assetId });
});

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
