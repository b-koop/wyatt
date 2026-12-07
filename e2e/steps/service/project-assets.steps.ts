import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext, Result } from '@wyatt/kernel';
import type { ProjectsScenario } from '../../support/projects-scenario';
import { Given, When, Then } from '../../support/fixtures';
import type { BusinessNeedRequest } from '@wyatt/procurement';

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

const unavailableAssetReviewAction = 'projects.scope_change.review';
const unavailableAssetApprovedAt = new Date('2026-01-21T00:00:00Z');
const unavailableAssetReviewDate = '2026-02-10';
const unavailableAssets = new WeakMap<ProjectsScenario, Pick<
  Awaited<ReturnType<ProjectsScenario['prepareAccounts']>>,
  'projects' | 'workflow' | 'lead' | 'approver' | 'administrator'
> & {
  operations: ExecutionContext;
  projectLead: ExecutionContext;
  planId: string;
  assetId: string;
  changeId: string;
}>();

function unavailableAssetFor(scenario: ProjectsScenario) {
  const asset = unavailableAssets.get(scenario);
  if (!asset) throw new Error('Expected an assigned project asset');
  return asset;
}

Given('a required asset is unavailable because it is already assigned or under maintenance', async ({ projectsScenario }) => {
  const { projects, workflow, lead, approver, administrator } = await projectsScenario.prepareAccounts();
  const operations: ExecutionContext = {
    ...lead, principal: { ...lead.principal, permissions: ['projects.asset.manage', 'projects.asset.read'] },
  };
  const projectLead: ExecutionContext = {
    ...lead, principal: { ...lead.principal, permissions: ['projects.plan.submit', 'projects.asset.read'] },
  };
  const planId = randomUUID();
  const assetId = randomUUID();
  const changeId = randomUUID();
  const group = await workflow.configureApprovalGroup(administrator, {
    name: 'Unavailable asset project approvers', approverPrincipalIds: [approver.principal.id],
  });
  if (!group.ok) throw new Error('Expected an unavailable asset approval group');
  for (const approvalAction of ['projects.plan.approve', unavailableAssetReviewAction]) {
    expect(await workflow.configureApprovalPolicy(administrator, {
      action: approvalAction, expression: { allOf: [{ groupId: group.value.id, mode: 'oneOf' }] },
    })).toMatchObject({ ok: true });
  }

  const deliverables = ['Confirm network coverage', 'Verify the network connection'];
  expect(await projects.submitProjectPlan(lead, {
    planId, outcome: 'Open the support desk', deliverables, ownerPrincipalId: lead.principal.id,
    milestones: [{ name: 'Network verified', targetDate: unavailableAssetReviewDate }],
    resourceNeeds: [name], costEstimate: { amountMinor: 500_000, currency: 'USD' }, assumptions: [],
  })).toMatchObject({ ok: true });
  const requests = await workflow.listApprovalRequestsForSubject(approver, { action: 'projects.plan.approve', subjectId: planId });
  if (!requests.ok || !requests.value[0]) throw new Error('Expected the unavailable asset project plan request');
  expect(await workflow.decideApprovalRequest({ ...approver, now: unavailableAssetApprovedAt }, {
    requestId: requests.value[0].id, decision: 'approved', reason: 'Project scope and resource plan agreed',
  })).toMatchObject({ ok: true });
  await projectsScenario.applyApprovalDecision(planId, unavailableAssetApprovedAt);

  expect(await projects.registerProjectAsset(operations, { assetId, name, supportedUses: [intendedUse] }))
    .toEqual({ ok: true, value: true });
  const operationsAtApproval = { ...operations, now: unavailableAssetApprovedAt };
  expect(await projects.assignProjectAsset(operationsAtApproval, {
    assetId, planId, taskIndex: 0, custodianPrincipalId: approver.principal.id, intendedUse,
    reviewDate: unavailableAssetReviewDate,
  })).toEqual({ ok: true, value: true });

  unavailableAssets.set(projectsScenario, {
    projects, workflow, lead, approver, administrator, operations: operationsAtApproval,
    projectLead: { ...projectLead, now: unavailableAssetApprovedAt }, planId, assetId, changeId,
  });
});

When('the operations owner reviews the project asset request', async ({ projectsScenario }) => {
  const { projects, operations, planId, assetId, approver } = unavailableAssetFor(projectsScenario);
  expect(await projects.getProjectAsset(operations, { assetId })).toMatchObject({
    ok: true, value: { status: 'assigned', assignment: { planId, taskIndex: 0, reviewDate: unavailableAssetReviewDate } },
  });
  expect(await projects.assignProjectAsset(operations, {
    assetId, planId, taskIndex: 1, custodianPrincipalId: approver.principal.id, intendedUse,
    reviewDate: unavailableAssetReviewDate,
  })).toEqual({ ok: false, error: { code: 'conflict' } });
});

Then('the asset is not represented as available for the requested period', async ({ projectsScenario }) => {
  const { projects, operations, assetId } = unavailableAssetFor(projectsScenario);
  expect(await projects.getProjectAsset(operations, { assetId }))
    .toMatchObject({ ok: true, value: { status: 'assigned' } });
});

Then('the project lead can see the constraint', async ({ projectsScenario }) => {
  const { projects, projectLead, planId, assetId, approver } = unavailableAssetFor(projectsScenario);
  expect(await projects.getProjectAsset(projectLead, { assetId })).toMatchObject({
    ok: true, value: {
      status: 'assigned',
      assignment: { planId, taskIndex: 0, custodianPrincipalId: approver.principal.id, reviewDate: unavailableAssetReviewDate },
    },
  });
});

Then('the project lead can request an approved substitute or schedule change', async ({ projectsScenario }) => {
  const { projects, workflow, lead, approver, planId, assetId, changeId } = unavailableAssetFor(projectsScenario);
  const change = {
    planId,
    changeId,
    deliverable: 'Verify the network connection after the tester becomes available',
    impacts: {
      schedule: 'Move network verification to after 2026-02-10',
      capacity: 'Keep the current project team',
      cost: 'No additional cost requested',
      risk: 'The support desk launch remains blocked until network verification is complete',
      acceptance: 'Network coverage is confirmed before launch',
    },
  };
  expect(await projects.proposeScopeChange({ ...lead, now: unavailableAssetApprovedAt }, change))
    .toEqual({ ok: true, value: true });
  expect(await projects.getScopeChangeForReview({ ...approver, now: unavailableAssetApprovedAt }, { changeId }))
    .toMatchObject({ ok: true, value: change });
  expect(await workflow.listApprovalRequestsForSubject(approver, {
    action: unavailableAssetReviewAction, subjectId: changeId,
  })).toMatchObject({ ok: true, value: [{ approverPrincipalId: approver.principal.id, actionable: true }] });
  expect(await projects.getProjectPlanForReview({ ...approver, now: unavailableAssetApprovedAt }, { planId }))
    .toMatchObject({
      ok: true,
      value: {
        status: 'approved',
        deliverables: ['Confirm network coverage', 'Verify the network connection'],
        milestones: [{ name: 'Network verified', targetDate: unavailableAssetReviewDate }],
      },
    });
  expect(await projects.getProjectAsset({ ...lead, now: unavailableAssetApprovedAt, principal: {
    ...lead.principal, permissions: ['projects.asset.read'],
  } }, { assetId })).toMatchObject({ ok: true, value: { status: 'assigned' } });
});

type ProjectAcquisition = Pick<
  Awaited<ReturnType<ProjectsScenario['prepareAccounts']>>,
  'lead' | 'procurement'
> & {
  projectLead: ExecutionContext;
  planId: string;
  projectNeed: string;
  requestedDeliveryDate: string;
  purpose: string;
  request?: Result<BusinessNeedRequest>;
};
const projectAcquisitions = new WeakMap<ProjectsScenario, ProjectAcquisition>();

function projectAcquisitionFor(scenario: ProjectsScenario) {
  const acquisition = projectAcquisitions.get(scenario);
  if (!acquisition) throw new Error('Expected a project acquisition request scenario');
  return acquisition;
}

Given('a project requires an asset that is not in available organizational stock', async ({ projectsScenario }) => {
  const accounts = await projectsScenario.prepareAccounts();
  const { projects, workflow, lead, approver, administrator } = accounts;
  const planApprovalAction = 'projects.plan.approve';
  const projectLead: ExecutionContext = {
    ...lead,
    principal: {
      ...lead.principal,
      permissions: [...lead.principal.permissions, 'projects.asset.read', 'procurement.request.create'],
    },
  };
  const assetId = randomUUID();
  const planId = randomUUID();
  const requestedDeliveryDate = '2026-02-15';
  const group = await workflow.configureApprovalGroup(administrator, {
    name: 'Project asset acquisition approvers', approverPrincipalIds: [approver.principal.id],
  });
  if (!group.ok) throw new Error('Expected a project asset acquisition approval group');
  expect(await workflow.configureApprovalPolicy(administrator, {
    action: planApprovalAction, expression: { allOf: [{ groupId: group.value.id, mode: 'oneOf' }] },
  })).toMatchObject({ ok: true });

  expect(await projects.submitProjectPlan(lead, {
    planId,
    outcome: 'Open the support desk',
    deliverables: ['Verify network connection'],
    ownerPrincipalId: lead.principal.id,
    milestones: [{ name: 'Network verification', targetDate: requestedDeliveryDate }],
    resourceNeeds: [name],
    costEstimate: { amountMinor: 500_000, currency: 'USD' },
    assumptions: [],
  })).toMatchObject({ ok: true });
  const approvalRequests = await workflow.listApprovalRequestsForSubject(approver, {
    action: planApprovalAction, subjectId: planId,
  });
  if (!approvalRequests.ok || !approvalRequests.value[0]) throw new Error('Expected the project plan approval request');
  expect(await workflow.decideApprovalRequest({ ...approver, now: unavailableAssetApprovedAt }, {
    requestId: approvalRequests.value[0].id, decision: 'approved', reason: 'Project need and resources agreed',
  })).toMatchObject({ ok: true });
  await projectsScenario.applyApprovalDecision(planId, unavailableAssetApprovedAt);
  const approvedPlan = await projects.getProjectPlanForReview({ ...approver, now: unavailableAssetApprovedAt }, { planId });
  expect(approvedPlan).toMatchObject({
    ok: true,
    value: {
      status: 'approved',
      outcome: 'Open the support desk',
      resourceNeeds: [name],
      milestones: [{ name: 'Network verification', targetDate: requestedDeliveryDate }],
    },
  });
  if (!approvedPlan.ok) throw new Error('Expected the approved project need to be available');
  const projectNeed = approvedPlan.value.resourceNeeds[0];
  const requiredDate = approvedPlan.value.milestones[0]?.targetDate;
  if (!projectNeed || !requiredDate) throw new Error('Expected the approved project need and required date');
  const purpose = `Project plan ${planId} (${approvedPlan.value.outcome}) requires ${projectNeed} for support desk network verification`;
  projectAcquisitions.set(projectsScenario, {
    lead,
    procurement: accounts.procurement,
    projectLead: { ...projectLead, now: unavailableAssetApprovedAt },
    planId,
    projectNeed,
    requestedDeliveryDate: requiredDate,
    purpose,
  });
});

When('the project lead submits an acquisition request', async ({ projectsScenario }) => {
  const acquisition = projectAcquisitionFor(projectsScenario);
  acquisition.request = await acquisition.procurement.submitBusinessNeedRequest(acquisition.projectLead, {
    item: acquisition.projectNeed,
    quantity: 1,
    workSite: 'North Plant',
    requestedDeliveryDate: acquisition.requestedDeliveryDate,
    purpose: acquisition.purpose,
  });
});

Then('the request is referred to the authorized procurement process with its project need', async ({ projectsScenario }) => {
  const acquisition = projectAcquisitionFor(projectsScenario);
  expect(acquisition.request).toMatchObject({
    ok: true,
    value: {
      requesterPrincipalId: acquisition.lead.principal.id,
      item: acquisition.projectNeed,
      quantity: 1,
      purpose: acquisition.purpose,
      status: 'pending_review',
    },
  });
});

Then('the referral includes the required date', async ({ projectsScenario }) => {
  const { request, requestedDeliveryDate } = projectAcquisitionFor(projectsScenario);
  expect(request).toMatchObject({ ok: true, value: { requestedDeliveryDate } });
});

Then('no purchase or supplier commitment is implied before procurement approval', async ({ projectsScenario }) => {
  const { request } = projectAcquisitionFor(projectsScenario);
  expect(request).toMatchObject({
    ok: true,
    value: { status: 'pending_review', commitmentStatus: 'none' },
  });
});

type ProjectAssetHandoffScenario = {
  projects: Awaited<ReturnType<ProjectsScenario['prepareAccounts']>>['projects'];
  operations: ExecutionContext;
  assetReader: ExecutionContext;
  assetId: string;
  previousCustodianPrincipalId: string;
  nextCustodianPrincipalId: string;
  handoffAt: Date;
};
const projectAssetHandoffs = new WeakMap<ProjectsScenario, ProjectAssetHandoffScenario>();
const projectAssetHandoffAt = new Date('2026-01-22T00:00:00Z');
const projectAssetHandoffReviewDate = '2026-02-10';
const projectAssetHandoffAssignmentAt = new Date('2026-01-21T00:00:00Z');

function projectAssetHandoffFor(scenario: ProjectsScenario) {
  const handoff = projectAssetHandoffs.get(scenario);
  if (!handoff) throw new Error('Expected an assigned project asset handoff');
  return handoff;
}

Given('an assigned asset must move from one project custodian to another', async ({ projectsScenario }) => {
  const { projects, workflow, lead, approver, administrator } = await projectsScenario.prepareAccounts();
  const operations: ExecutionContext = {
    ...administrator,
    principal: { ...administrator.principal, permissions: ['projects.asset.manage', 'projects.asset.read'] },
  };
  const assetReader: ExecutionContext = {
    ...approver, principal: { ...approver.principal, permissions: ['projects.asset.read'] },
  };
  const planApprovalAction = 'projects.plan.approve';
  const assetId = randomUUID();
  const planId = randomUUID();
  const previousCustodianPrincipalId = lead.principal.id;
  const nextCustodianPrincipalId = approver.principal.id;
  const group = await workflow.configureApprovalGroup(administrator, {
    name: 'Project asset handoff approvers', approverPrincipalIds: [approver.principal.id],
  });
  if (!group.ok) throw new Error('Expected a project asset handoff approval group');
  expect(await workflow.configureApprovalPolicy(administrator, {
    action: planApprovalAction, expression: { allOf: [{ groupId: group.value.id, mode: 'oneOf' }] },
  })).toMatchObject({ ok: true });
  expect(await projects.submitProjectPlan(lead, {
    planId,
    outcome: 'Open the support desk',
    deliverables: ['Confirm network coverage'],
    ownerPrincipalId: lead.principal.id,
    milestones: [{ name: 'Network verified', targetDate: projectAssetHandoffReviewDate }],
    resourceNeeds: [name],
    costEstimate: { amountMinor: 500_000, currency: 'USD' },
    assumptions: [],
  })).toMatchObject({ ok: true });
  const approvalRequests = await workflow.listApprovalRequestsForSubject(approver, {
    action: planApprovalAction, subjectId: planId,
  });
  if (!approvalRequests.ok || !approvalRequests.value[0]) throw new Error('Expected the project plan approval request');
  expect(await workflow.decideApprovalRequest({ ...approver, now: projectAssetHandoffAssignmentAt }, {
    requestId: approvalRequests.value[0].id, decision: 'approved', reason: 'Project resource plan agreed',
  })).toMatchObject({ ok: true });
  await projectsScenario.applyApprovalDecision(planId, projectAssetHandoffAssignmentAt);
  expect(await projects.registerProjectAsset(operations, { assetId, name, supportedUses: [intendedUse] }))
    .toEqual({ ok: true, value: true });
  const operationsAtApproval = { ...operations, now: projectAssetHandoffAssignmentAt };
  const readerAtApproval = { ...assetReader, now: projectAssetHandoffAssignmentAt };
  expect(await projects.assignProjectAsset(operationsAtApproval, {
    assetId, planId, taskIndex: 0, custodianPrincipalId: previousCustodianPrincipalId, intendedUse,
    reviewDate: projectAssetHandoffReviewDate,
  })).toEqual({ ok: true, value: true });
  expect(await projects.getProjectAsset(readerAtApproval, { assetId })).toMatchObject({
    ok: true, value: { status: 'assigned', assignment: { custodianPrincipalId: previousCustodianPrincipalId } },
  });
  projectAssetHandoffs.set(projectsScenario, {
    projects,
    operations: { ...operations, now: projectAssetHandoffAt },
    assetReader: { ...assetReader, now: projectAssetHandoffAt },
    assetId,
    previousCustodianPrincipalId,
    nextCustodianPrincipalId,
    handoffAt: projectAssetHandoffAt,
  });
});

When('the operations owner records the handoff', async ({ projectsScenario }) => {
  const handoff = projectAssetHandoffFor(projectsScenario);
  expect(await handoff.projects.recordProjectAssetHandoff(handoff.operations, {
    assetId: handoff.assetId,
    fromCustodianPrincipalId: handoff.previousCustodianPrincipalId,
    toCustodianPrincipalId: handoff.nextCustodianPrincipalId,
  })).toEqual({ ok: true, value: true });
});

Then('the current custodian is visible', async ({ projectsScenario }) => {
  const handoff = projectAssetHandoffFor(projectsScenario);
  const current = await handoff.projects.getProjectAsset(handoff.assetReader, { assetId: handoff.assetId });
  expect(current).toMatchObject({
    ok: true, value: {
      status: 'assigned',
      assignment: {
        custodianPrincipalId: handoff.nextCustodianPrincipalId,
        assignedAt: projectAssetHandoffAssignmentAt,
      },
    },
  });
});

Then('the handoff date is visible in the asset history', async ({ projectsScenario }) => {
  const handoff = projectAssetHandoffFor(projectsScenario);
  expect(await handoff.projects.getProjectAssetHandoffHistory(handoff.assetReader, { assetId: handoff.assetId }))
    .toMatchObject({
      ok: true,
      value: [{
        assetId: handoff.assetId,
        fromCustodianPrincipalId: handoff.previousCustodianPrincipalId,
        toCustodianPrincipalId: handoff.nextCustodianPrincipalId,
        recordedByPrincipalId: handoff.operations.principal.id,
        handedOffAt: handoff.handoffAt,
      }],
    });
});

Then('the prior custodian is no longer shown as the current custodian', async ({ projectsScenario }) => {
  const handoff = projectAssetHandoffFor(projectsScenario);
  const current = await handoff.projects.getProjectAsset(handoff.assetReader, { assetId: handoff.assetId });
  if (!current.ok || current.value.status !== 'assigned') throw new Error('Expected the asset to remain assigned');
  expect(current.value.assignment.custodianPrincipalId).not.toBe(handoff.previousCustodianPrincipalId);
});
