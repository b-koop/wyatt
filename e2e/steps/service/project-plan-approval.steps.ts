import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { ProjectsScenario } from '../../support/projects-scenario';
import { Given, When, Then } from '../../support/fixtures';

const action = 'projects.plan.approve';
const decidedAt = new Date('2026-01-21T00:00:00Z');
const scope = {
  outcome: 'Open the new customer support desk',
  deliverables: ['Prepared training materials', 'Operational support desk'],
  milestones: [{ name: 'Pilot begins', targetDate: '2026-02-10' }],
  resourceNeeds: ['Two support specialists'],
  assumptions: ['Workspace access is already available'],
};
const plans = new WeakMap<ProjectsScenario, Awaited<ReturnType<ProjectsScenario['prepareAccounts']>> & {
  planId: string;
  costEstimate?: { amountMinor: number; currency: string };
}>();

function planFor(scenario: ProjectsScenario) {
  const plan = plans.get(scenario);
  if (!plan) throw new Error('Expected a proposed project plan');
  return plan;
}

Given('a project proposal names its intended outcome, deliverables, owner, milestones', async ({ projectsScenario }) => {
  const actors = await projectsScenario.prepareAccounts();
  const { workflow, administrator, approver } = actors;
  const group = await workflow.configureApprovalGroup(administrator, {
    name: 'Project plan approvers', approverPrincipalIds: [approver.principal.id],
  });
  if (!group.ok) throw new Error('Expected a project plan approval group');
  expect(await workflow.configureApprovalPolicy(administrator, {
    action, expression: { allOf: [{ groupId: group.value.id, mode: 'oneOf' }] },
  })).toMatchObject({ ok: true });
  plans.set(projectsScenario, { ...actors, planId: randomUUID() });
});

Given('the proposal includes a cost estimate', async ({ projectsScenario }) => {
  planFor(projectsScenario).costEstimate = { amountMinor: 500_000, currency: 'USD' };
});

When('the project lead submits the plan for approval', async ({ projectsScenario }) => {
  const { projects, workflow, planId, lead, approver, costEstimate } = planFor(projectsScenario);
  if (!costEstimate) throw new Error('Expected the project cost estimate');
  const requester = {
    ...approver, principal: { ...approver.principal, permissions: ['workflow.approval.request'] },
  };
  expect(await workflow.requestApproval(requester, { action, subjectId: planId }))
    .toEqual({ ok: false, error: { code: 'forbidden' } });
  const input = { ...scope, planId, ownerPrincipalId: lead.principal.id, costEstimate };
  expect(await projects.submitProjectPlan(approver, input)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await Promise.all([projects.submitProjectPlan(lead, input), projects.submitProjectPlan(lead, input)]))
    .toEqual([{ ok: true, value: true }, { ok: true, value: true }]);
  expect(await projects.submitProjectPlan(lead, { ...input, outcome: 'Changed outcome' }))
    .toEqual({ ok: false, error: { code: 'conflict' } });
});

Then('the approver can review the scope, schedule, resource needs, cost', async ({ projectsScenario }) => {
  const { projects, planId, lead, approver, costEstimate } = planFor(projectsScenario);
  expect(await projects.getProjectPlanForReview(approver, { planId })).toEqual({
    ok: true, value: {
      ...scope, planId, ownerPrincipalId: lead.principal.id, costEstimate, submittedAt: lead.now, status: 'pending_approval', decision: null,
    },
  });
  expect(await projects.getProjectPlanForReview({
    ...approver, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, { planId })).toEqual({ ok: false, error: { code: 'not_found' } });
});

Then('the approver can review the assumptions', async ({ projectsScenario }) => {
  const { projects, planId, approver } = planFor(projectsScenario);
  expect(await projects.getProjectPlanForReview(approver, { planId }))
    .toMatchObject({ ok: true, value: { assumptions: scope.assumptions } });
});

Then('the project remains unapproved until an authorized approver records a decision', async ({ projectsScenario }) => {
  const { projects, workflow, planId, lead, approver } = planFor(projectsScenario);
  const assignments = await workflow.listApprovalRequestsForSubject(approver, { action, subjectId: planId });
  expect(assignments).toMatchObject({ ok: true, value: [{ approverPrincipalId: approver.principal.id, actionable: true }] });
  if (!assignments.ok || !assignments.value[0]) throw new Error('Expected a routed project plan request');
  const decision = { requestId: assignments.value[0].id, decision: 'approved' as const, reason: 'Scope, cost, and capacity confirmed' };
  expect(await workflow.decideApprovalRequest({
    ...lead, now: decidedAt, principal: { ...lead.principal, permissions: ['workflow.approval.decide'] },
  }, decision)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workflow.decideApprovalRequest({ ...approver, now: decidedAt }, decision)).toMatchObject({ ok: true });
  const reviewer = { ...approver, now: decidedAt };
  expect(await projects.getProjectPlanForReview(reviewer, { planId }))
    .toMatchObject({ ok: true, value: { status: 'pending_approval' } });
  await projectsScenario.applyApprovalDecision(planId, decidedAt);
  expect(await projects.getProjectPlanForReview(reviewer, { planId })).toMatchObject({
    ok: true, value: { status: 'approved', decision: { reasons: [decision.reason], recordedAt: decidedAt } },
  });
});

const scopeChangeAction = 'projects.scope_change.review';
const changes = new WeakMap<ProjectsScenario, Awaited<ReturnType<ProjectsScenario['prepareAccounts']>> & {
  planId: string;
  changeId: string;
  deliverable: string;
}>();
const impacts = {
  schedule: 'Add two days to the pilot',
  capacity: 'Assign one additional specialist',
  cost: 'Allocate USD 1,500',
  risk: 'Training may be delayed',
  acceptance: 'The desk can route after-hours requests',
};

function changeFor(scenario: ProjectsScenario) {
  const change = changes.get(scenario);
  if (!change) throw new Error('Expected a proposed scope change');
  return change;
}

Given('an approved project has a baseline scope', async ({ projectsScenario }) => {
  const actors = await projectsScenario.prepareAccounts();
  const { workflow, projects, administrator, lead, approver } = actors;
  const group = await workflow.configureApprovalGroup(administrator, {
    name: 'Project governance', approverPrincipalIds: [approver.principal.id],
  });
  if (!group.ok) throw new Error('Expected a governance approval group');
  for (const approvalAction of [action, scopeChangeAction]) {
    expect(await workflow.configureApprovalPolicy(administrator, {
      action: approvalAction, expression: { allOf: [{ groupId: group.value.id, mode: 'oneOf' }] },
    })).toMatchObject({ ok: true });
  }
  const planId = randomUUID();
  expect(await projects.submitProjectPlan(lead, {
    ...scope, planId, ownerPrincipalId: lead.principal.id, costEstimate: { amountMinor: 500_000, currency: 'USD' },
  })).toMatchObject({ ok: true });
  const assignments = await workflow.listApprovalRequestsForSubject(approver, { action, subjectId: planId });
  if (!assignments.ok || !assignments.value[0]) throw new Error('Expected the baseline approval request');
  expect(await workflow.decideApprovalRequest({ ...approver, now: decidedAt }, {
    requestId: assignments.value[0].id, decision: 'approved', reason: 'Baseline agreed',
  })).toMatchObject({ ok: true });
  await projectsScenario.applyApprovalDecision(planId, decidedAt);
  changes.set(projectsScenario, { ...actors, planId, changeId: randomUUID(), deliverable: '' });
});

Given('the project has a requested additional deliverable', async ({ projectsScenario }) => {
  changeFor(projectsScenario).deliverable = 'After-hours escalation guide';
});

When('the project lead records the proposed scope change', async ({ projectsScenario }) => {
  const { projects, planId, changeId, deliverable, lead } = changeFor(projectsScenario);
  const actor = { ...lead, now: decidedAt };
  const input = { planId, changeId, deliverable, impacts };
  expect(await projects.proposeScopeChange(actor, input)).toEqual({ ok: true, value: true });
  expect(await projects.proposeScopeChange(actor, input)).toEqual({ ok: true, value: true });
  expect(await projects.proposeScopeChange(actor, { ...input, deliverable: 'Different request' }))
    .toEqual({ ok: false, error: { code: 'conflict' } });
});

Then('the change is distinguishable from the approved baseline', async ({ projectsScenario }) => {
  const { projects, planId, changeId, deliverable, approver } = changeFor(projectsScenario);
  const reviewer = { ...approver, now: decidedAt };
  expect(await projects.getScopeChangeForReview(reviewer, { changeId })).toMatchObject({
    ok: true, value: { planId, changeId, deliverable, submittedAt: decidedAt },
  });
  expect(await projects.getProjectPlanForReview(reviewer, { planId }))
    .toMatchObject({ ok: true, value: { status: 'approved', deliverables: scope.deliverables } });
});

Then('impacts on schedule, capacity, cost, risk, as well as acceptance are available for decision', async ({ projectsScenario }) => {
  const { projects, workflow, changeId, approver } = changeFor(projectsScenario);
  const reviewer = { ...approver, now: decidedAt };
  expect(await workflow.listApprovalRequestsForSubject(reviewer, { action: scopeChangeAction, subjectId: changeId }))
    .toMatchObject({ ok: true, value: [{ approverPrincipalId: approver.principal.id, actionable: true }] });
  expect(await projects.getScopeChangeForReview(reviewer, { changeId })).toMatchObject({ ok: true, value: { impacts } });
  expect(await projects.getScopeChangeForReview({
    ...reviewer, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, { changeId })).toEqual({ ok: false, error: { code: 'not_found' } });
});

Then('no changed baseline is implied before approval', async ({ projectsScenario }) => {
  const { projects, planId, approver } = changeFor(projectsScenario);
  expect(await projects.getProjectPlanForReview({ ...approver, now: decidedAt }, { planId })).toMatchObject({
    ok: true, value: { ...scope, status: 'approved', decision: { reasons: ['Baseline agreed'] } },
  });
});

const riskAction = 'projects.risk.disposition';
const risks = new WeakMap<ProjectsScenario, Awaited<ReturnType<ProjectsScenario['prepareAccounts']>> & {
  riskId: string;
  planId: string;
}>();
const riskDetails = {
  risk: 'A supplier may miss the delivery date',
  impact: 'The pilot could open a week late',
  requestedDecision: 'Decide whether to authorize an alternate supplier',
  exposure: 8,
  tolerance: 8,
  leadAuthority: 7,
};

function riskFor(scenario: ProjectsScenario) {
  const risk = risks.get(scenario);
  if (!risk) throw new Error('Expected a recorded project risk');
  return risk;
}

Given("a project risk exceeds the recorded tolerance or the lead's decision authority", async ({ projectsScenario }) => {
  const actors = await projectsScenario.prepareAccounts();
  const { projects, workflow, lead, approver, administrator } = actors;
  const group = await workflow.configureApprovalGroup(administrator, {
    name: 'Project risk governance', approverPrincipalIds: [approver.principal.id],
  });
  if (!group.ok) throw new Error('Expected a risk governance group');
  for (const approvalAction of [action, riskAction]) {
    expect(await workflow.configureApprovalPolicy(administrator, {
      action: approvalAction, expression: { allOf: [{ groupId: group.value.id, mode: 'oneOf' }] },
    })).toMatchObject({ ok: true });
  }
  const planId = randomUUID();
  expect(await projects.submitProjectPlan(lead, {
    ...scope, planId, ownerPrincipalId: lead.principal.id, costEstimate: { amountMinor: 500_000, currency: 'USD' },
  })).toMatchObject({ ok: true });
  const riskId = randomUUID();
  const payload = { ...riskDetails, planId, riskId, ownerPrincipalId: lead.principal.id };
  expect(await projects.recordProjectRisk(lead, payload)).toEqual({ ok: true, value: true });
  expect(await projects.getProjectRiskForReview(approver, { riskId }))
    .toEqual({ ok: false, error: { code: 'not_found' } });
  const withinLimits = randomUUID();
  expect(await projects.recordProjectRisk(lead, { ...payload, riskId: withinLimits, exposure: 7 }))
    .toEqual({ ok: true, value: true });
  expect(await projects.escalateProjectRisk(lead, { riskId: withinLimits }))
    .toEqual({ ok: false, error: { code: 'conflict' } });
  risks.set(projectsScenario, { ...actors, planId, riskId });
});

When('the project lead escalates the risk', async ({ projectsScenario }) => {
  const { projects, lead, approver, riskId } = riskFor(projectsScenario);
  expect(await projects.escalateProjectRisk(approver, { riskId })).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await Promise.all([projects.escalateProjectRisk(lead, { riskId }), projects.escalateProjectRisk(lead, { riskId })]))
    .toEqual([{ ok: true, value: true }, { ok: true, value: true }]);
});

Then('the responsible governance role receives the risk, impact, owner', async ({ projectsScenario }) => {
  const { projects, workflow, lead, approver, planId, riskId } = riskFor(projectsScenario);
  expect(await workflow.listApprovalRequestsForSubject(approver, { action: riskAction, subjectId: riskId }))
    .toMatchObject({ ok: true, value: [{ approverPrincipalId: approver.principal.id, actionable: true }] });
  expect(await projects.getProjectRiskForReview({
    ...approver, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, { riskId })).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await projects.getProjectRiskForReview(approver, { riskId })).toMatchObject({
    ok: true, value: { planId, riskId, risk: riskDetails.risk, impact: riskDetails.impact, ownerPrincipalId: lead.principal.id },
  });
});

Then('the role receives the requested decision', async ({ projectsScenario }) => {
  const { projects, approver, riskId } = riskFor(projectsScenario);
  expect(await projects.getProjectRiskForReview(approver, { riskId }))
    .toMatchObject({ ok: true, value: { requestedDecision: riskDetails.requestedDecision } });
});

Then('the risk remains open until an authorized disposition is recorded', async ({ projectsScenario }) => {
  const { projects, workflow, lead, approver, riskId } = riskFor(projectsScenario);
  const reviewer = { ...approver, now: decidedAt };
  expect(await projects.getProjectRiskForReview(reviewer, { riskId }))
    .toMatchObject({ ok: true, value: { status: 'open', disposition: null } });
  const assignments = await workflow.listApprovalRequestsForSubject(reviewer, { action: riskAction, subjectId: riskId });
  if (!assignments.ok || !assignments.value[0]) throw new Error('Expected a risk disposition request');
  const decision = { requestId: assignments.value[0].id, decision: 'approved' as const, reason: 'Authorize the backup supplier' };
  expect(await workflow.decideApprovalRequest({
    ...lead, now: decidedAt, principal: { ...lead.principal, permissions: ['workflow.approval.decide'] },
  }, decision)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workflow.decideApprovalRequest(reviewer, decision)).toMatchObject({ ok: true });
  expect(await projects.getProjectRiskForReview(reviewer, { riskId }))
    .toMatchObject({ ok: true, value: { status: 'disposed', disposition: { outcome: 'approved', reasons: [decision.reason] } } });
});

const budgetAction = 'projects.budget_exception.approve';
const effectiveDate = '2026-02-08';
const budgetDecidedAt = new Date('2026-02-03T00:00:00Z');
const budgetExceptions = new WeakMap<ProjectsScenario, Awaited<ReturnType<ProjectsScenario['prepareAccounts']>> & {
  approvedId: string;
  rejectedId: string;
  pendingId: string;
}>();
const budgetRationale = 'Authorize additional equipment before making commitments';

function budgetFor(scenario: ProjectsScenario) {
  const budget = budgetExceptions.get(scenario);
  if (!budget) throw new Error('Expected budget exceptions');
  return budget;
}

Given('forecast project cost exceeds the approved budget', async ({ projectsScenario }) => {
  const actors = await projectsScenario.prepareAccounts();
  const { projects, workflow, administrator, lead, approver } = actors;
  const group = await workflow.configureApprovalGroup(administrator, {
    name: 'Budget approvers', approverPrincipalIds: [approver.principal.id],
  });
  if (!group.ok) throw new Error('Expected a budget approval group');
  for (const approvalAction of [action, budgetAction]) {
    expect(await workflow.configureApprovalPolicy(administrator, {
      action: approvalAction, expression: { allOf: [{ groupId: group.value.id, mode: 'oneOf' }] },
    })).toMatchObject({ ok: true });
  }
  const planId = randomUUID();
  expect(await projects.submitProjectPlan(lead, {
    ...scope, planId, ownerPrincipalId: lead.principal.id, costEstimate: { amountMinor: 500_000, currency: 'USD' },
  })).toMatchObject({ ok: true });
  const requests = await workflow.listApprovalRequestsForSubject(approver, { action, subjectId: planId });
  if (!requests.ok || !requests.value[0]) throw new Error('Expected a project plan request');
  expect(await workflow.decideApprovalRequest({ ...approver, now: decidedAt }, {
    requestId: requests.value[0].id, decision: 'approved', reason: 'Baseline budget agreed',
  })).toMatchObject({ ok: true });
  await projectsScenario.applyApprovalDecision(planId, decidedAt);

  const approvedId = randomUUID();
  const rejectedId = randomUUID();
  const pendingId = randomUUID();
  const input = { planId, forecastAmountMinor: 630_000, proposedAmountMinor: 650_000, effectiveDate };
  const owner = { ...lead, now: decidedAt };
  expect(await projects.requestBudgetException(owner, { ...input, exceptionId: randomUUID(), forecastAmountMinor: 500_000 }))
    .toEqual({ ok: false, error: { code: 'conflict' } });
  for (const exceptionId of [approvedId, rejectedId, pendingId]) {
    expect(await projects.requestBudgetException(owner, { ...input, exceptionId })).toEqual({ ok: true, value: true });
  }
  expect(await projects.requestBudgetException(owner, { ...input, exceptionId: approvedId })).toEqual({ ok: true, value: true });
  expect(await projects.requestBudgetException(owner, { ...input, exceptionId: approvedId, proposedAmountMinor: 660_000 }))
    .toEqual({ ok: false, error: { code: 'conflict' } });
  budgetExceptions.set(projectsScenario, { ...actors, approvedId, rejectedId, pendingId });
});

When('the budget approver records an exception decision', async ({ projectsScenario }) => {
  const { workflow, lead, approver, approvedId, rejectedId } = budgetFor(projectsScenario);
  const reviewer = { ...approver, now: budgetDecidedAt };
  for (const [exceptionId, decision, reason] of [
    [approvedId, 'approved', budgetRationale],
    [rejectedId, 'rejected', 'Use the existing equipment instead'],
  ] as const) {
    const requests = await workflow.listApprovalRequestsForSubject(reviewer, { action: budgetAction, subjectId: exceptionId });
    if (!requests.ok || !requests.value[0]) throw new Error('Expected a budget review request');
    const vote = { requestId: requests.value[0].id, decision, reason };
    expect(await workflow.decideApprovalRequest({
      ...lead, now: budgetDecidedAt, principal: { ...lead.principal, permissions: ['workflow.approval.decide'] },
    }, vote)).toEqual({ ok: false, error: { code: 'forbidden' } });
    expect(await workflow.decideApprovalRequest(reviewer, vote)).toMatchObject({ ok: true });
  }
});

Then('the approved amount, decision, rationale, including its effective date, are visible to the project lead', async ({ projectsScenario }) => {
  const { projects, lead, approvedId } = budgetFor(projectsScenario);
  expect(await projects.getBudgetException({ ...lead, now: budgetDecidedAt }, { exceptionId: approvedId })).toMatchObject({
    ok: true, value: {
      decision: 'approved', rationale: [budgetRationale], approvedAmountMinor: 650_000, currency: 'USD', effectiveDate,
      effectiveFundingAmountMinor: null,
    },
  });
  expect(await projects.getBudgetException({ ...lead, now: decidedAt }, { exceptionId: approvedId }))
    .toMatchObject({ ok: true, value: { decision: 'pending', approvedAmountMinor: null, effectiveFundingAmountMinor: null } });
  expect(await projects.getBudgetException({ ...lead, now: new Date(effectiveDate) }, { exceptionId: approvedId }))
    .toMatchObject({ ok: true, value: { effectiveFundingAmountMinor: 650_000 } });
});

Then('a rejected or pending exception does not appear as approved funding', async ({ projectsScenario }) => {
  const { projects, lead, rejectedId, pendingId } = budgetFor(projectsScenario);
  for (const [exceptionId, decision] of [[rejectedId, 'rejected'], [pendingId, 'pending']] as const) {
    expect(await projects.getBudgetException({ ...lead, now: budgetDecidedAt }, { exceptionId })).toMatchObject({
      ok: true, value: { decision, approvedAmountMinor: null, effectiveFundingAmountMinor: null },
    });
  }
});

const milestoneReviews = new WeakMap<ProjectsScenario, {
  planId: string;
  lead: ExecutionContext;
  ownerId: string;
  projects: Awaited<ReturnType<ProjectsScenario['prepareAccounts']>>['projects'];
}>();
const milestoneTarget = '2026-02-10';
const milestoneForecast = '2026-02-15';
const milestoneReviewDate = new Date('2026-02-12T12:00:00Z');

function milestoneFor(scenario: ProjectsScenario) {
  const milestone = milestoneReviews.get(scenario);
  if (!milestone) throw new Error('Expected a project milestone');
  return milestone;
}

Given('a project milestone has a target date', async ({ projectsScenario }) => {
  const { projects, workflow, lead, approver, administrator } = await projectsScenario.prepareAccounts();
  const group = await workflow.configureApprovalGroup(administrator, {
    name: 'Milestone plan approvers', approverPrincipalIds: [approver.principal.id],
  });
  if (!group.ok) throw new Error('Expected a milestone approval group');
  expect(await workflow.configureApprovalPolicy(administrator, {
    action, expression: { allOf: [{ groupId: group.value.id, mode: 'oneOf' }] },
  })).toMatchObject({ ok: true });
  const planId = randomUUID();
  expect(await projects.submitProjectPlan(lead, {
    ...scope, planId, ownerPrincipalId: lead.principal.id,
    milestones: [{ name: 'Pilot begins', targetDate: milestoneTarget }],
    costEstimate: { amountMinor: 500_000, currency: 'USD' },
  })).toMatchObject({ ok: true });
  const requests = await workflow.listApprovalRequestsForSubject(approver, { action, subjectId: planId });
  if (!requests.ok || !requests.value[0]) throw new Error('Expected a milestone plan approval request');
  expect(await workflow.decideApprovalRequest({ ...approver, now: decidedAt }, {
    requestId: requests.value[0].id, decision: 'approved', reason: 'Milestone schedule agreed',
  })).toMatchObject({ ok: true });
  await projectsScenario.applyApprovalDecision(planId, decidedAt);
  milestoneReviews.set(projectsScenario, { planId, lead, ownerId: approver.principal.id, projects });
});

Given('it remains incomplete after that date', async ({ projectsScenario }) => {
  const { projects, planId, lead, ownerId } = milestoneFor(projectsScenario);
  const targetDay = { ...lead, now: new Date(`${milestoneTarget}T23:59:59Z`) };
  const input = { planId, milestoneIndex: 0, ownerPrincipalId: ownerId, completed: false, forecastDate: milestoneForecast };
  expect(await projects.recordMilestoneProgress(targetDay, input)).toEqual({ ok: true, value: true });
  expect(await projects.recordMilestoneProgress(targetDay, input)).toEqual({ ok: true, value: true });
  expect(await projects.recordMilestoneProgress(targetDay, { ...input, forecastDate: '2026-02-18' }))
    .toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await projects.getMilestoneReview(targetDay, { planId, milestoneIndex: 0 }))
    .toMatchObject({ ok: true, value: { status: 'incomplete', targetDate: milestoneTarget } });
  expect(await projects.recordMilestoneProgress({ ...lead, now: new Date('2026-02-16T00:00:00Z') }, {
    ...input, completed: true,
  })).toEqual({ ok: true, value: true });
});

When('the project lead reviews the milestone', async ({ projectsScenario }) => {
  const { projects, lead, planId } = milestoneFor(projectsScenario);
  expect(await projects.getMilestoneReview({ ...lead, now: milestoneReviewDate }, { planId, milestoneIndex: 0 }))
    .toMatchObject({ ok: true, value: { name: 'Pilot begins', targetDate: milestoneTarget } });
  expect(await projects.getMilestoneReview({
    ...lead, now: milestoneReviewDate, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, { planId, milestoneIndex: 0 })).toEqual({ ok: false, error: { code: 'not_found' } });
});

Then('the milestone is shown as late with its owner', async ({ projectsScenario }) => {
  const { projects, lead, planId, ownerId } = milestoneFor(projectsScenario);
  expect(await projects.getMilestoneReview({ ...lead, now: milestoneReviewDate }, { planId, milestoneIndex: 0 }))
    .toMatchObject({ ok: true, value: { status: 'late', ownerPrincipalId: ownerId } });
  expect(await projects.getMilestoneReview({ ...lead, now: new Date('2026-02-16T00:00:00Z') }, { planId, milestoneIndex: 0 }))
    .toMatchObject({ ok: true, value: { status: 'completed' } });
});

Then('the current forecast is shown', async ({ projectsScenario }) => {
  const { projects, lead, planId } = milestoneFor(projectsScenario);
  expect(await projects.getMilestoneReview({ ...lead, now: milestoneReviewDate }, { planId, milestoneIndex: 0 }))
    .toMatchObject({ ok: true, value: { forecastDate: milestoneForecast, targetDate: milestoneTarget } });
});

const projectCloseouts = new WeakMap<ProjectsScenario, {
  planId: string;
  lead: ExecutionContext;
  reviewer: ExecutionContext;
  projects: Awaited<ReturnType<ProjectsScenario['prepareAccounts']>>['projects'];
}>();
const closeoutTime = new Date('2026-02-21T13:00:00Z');

function closeoutFor(scenario: ProjectsScenario) {
  const closeout = projectCloseouts.get(scenario);
  if (!closeout) throw new Error('Expected an approved project ready for closeout');
  return closeout;
}

function closeoutSummary(closeout: ReturnType<typeof closeoutFor>) {
  const { planId, reviewer } = closeout;
  return {
    planId,
    outcome: 'The customer support desk opened and completed its first pilot',
    finalCostAmountMinor: 480_000,
    unresolvedRisks: [{
      item: 'Supplier response times may slip', ownerPrincipalId: reviewer.principal.id,
      disposition: 'Monitor the supplier during the first operations review',
    }],
    handoffs: [{
      item: 'Support desk operations', ownerPrincipalId: reviewer.principal.id,
      disposition: 'Transfer the operating guide and incident queue to Operations',
    }],
  };
}

Given('all required deliverables have recorded acceptance', async ({ projectsScenario }) => {
  const { projects, workflow, lead, approver, administrator } = await projectsScenario.prepareAccounts();
  const group = await workflow.configureApprovalGroup(administrator, {
    name: 'Closeout plan approvers', approverPrincipalIds: [approver.principal.id],
  });
  if (!group.ok) throw new Error('Expected a closeout plan approval group');
  expect(await workflow.configureApprovalPolicy(administrator, {
    action, expression: { allOf: [{ groupId: group.value.id, mode: 'oneOf' }] },
  })).toMatchObject({ ok: true });
  const planId = randomUUID();
  expect(await projects.submitProjectPlan(lead, {
    ...scope, planId, ownerPrincipalId: lead.principal.id, costEstimate: { amountMinor: 500_000, currency: 'USD' },
  })).toMatchObject({ ok: true });
  const requests = await workflow.listApprovalRequestsForSubject(approver, { action, subjectId: planId });
  if (!requests.ok || !requests.value[0]) throw new Error('Expected a closeout plan approval request');
  expect(await workflow.decideApprovalRequest({ ...approver, now: decidedAt }, {
    requestId: requests.value[0].id, decision: 'approved', reason: 'Closeout baseline agreed',
  })).toMatchObject({ ok: true });
  await projectsScenario.applyApprovalDecision(planId, decidedAt);

  const reviewer: ExecutionContext = {
    ...approver, principal: { ...approver.principal, permissions: [...approver.principal.permissions, 'projects.deliverable.accept'] },
  };
  const closeout = { projects, planId, lead, reviewer };
  const reviewTime = new Date('2026-02-21T10:00:00Z');
  const acceptance = { planId, deliverableIndex: 0, evidence: 'Training package reviewed and accepted' };
  expect(await projects.acceptProjectDeliverable({ ...lead, now: reviewTime }, acceptance))
    .toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await projects.acceptProjectDeliverable({ ...reviewer, now: reviewTime }, acceptance))
    .toEqual({ ok: true, value: true });
  expect(await projects.closeProject({ ...lead, now: reviewTime }, closeoutSummary(closeout)))
    .toMatchObject({ ok: false, error: { code: 'conflict', details: { missingDeliverableIndexes: [1] } } });
  expect(await projects.getProjectCloseout({ ...lead, now: reviewTime }, { planId }))
    .toMatchObject({ ok: true, value: { status: 'open', record: null } });
  expect(await projects.acceptProjectDeliverable({ ...reviewer, now: new Date('2026-02-21T12:00:00Z') }, {
    ...acceptance, deliverableIndex: 1, evidence: 'Operations witnessed the support desk pilot',
  })).toEqual({ ok: true, value: true });
  projectCloseouts.set(projectsScenario, closeout);
});

Given('open work has a named disposition', async ({ projectsScenario }) => {
  const closeout = closeoutFor(projectsScenario);
  const summary = closeoutSummary(closeout);
  expect(await closeout.projects.closeProject({ ...closeout.lead, now: closeoutTime }, {
    ...summary, handoffs: [{ ...summary.handoffs[0], disposition: '' }],
  })).toEqual({ ok: false, error: { code: 'invalid_input' } });
});

When('the project lead requests project closeout', async ({ projectsScenario }) => {
  const closeout = closeoutFor(projectsScenario);
  const { projects, lead } = closeout;
  const summary = closeoutSummary(closeout);
  const owner = { ...lead, now: closeoutTime };
  expect(await Promise.all([projects.closeProject(owner, summary), projects.closeProject(owner, summary)]))
    .toEqual([{ ok: true, value: true }, { ok: true, value: true }]);
  expect(await projects.closeProject(owner, { ...summary, finalCostAmountMinor: 490_000 }))
    .toEqual({ ok: false, error: { code: 'conflict' } });
});

Then('the closeout record summarizes outcome, final cost, unresolved risks', async ({ projectsScenario }) => {
  const closeout = closeoutFor(projectsScenario);
  const { projects, lead, planId } = closeout;
  const { outcome, finalCostAmountMinor, unresolvedRisks } = closeoutSummary(closeout);
  expect(await projects.getProjectCloseout({ ...lead, now: closeoutTime }, { planId }))
    .toMatchObject({ ok: true, value: {
      status: 'complete', record: { outcome, finalCostAmountMinor, currency: 'USD', unresolvedRisks, closedAt: closeoutTime },
    } });
});

Then('the closeout record summarizes operational handoffs', async ({ projectsScenario }) => {
  const closeout = closeoutFor(projectsScenario);
  const { projects, reviewer, planId } = closeout;
  expect(await projects.getProjectCloseout({ ...reviewer, now: closeoutTime }, { planId }))
    .toMatchObject({ ok: true, value: { record: { handoffs: closeoutSummary(closeout).handoffs } } });
});

Then('the project is not represented as complete while required acceptance remains outstanding', async ({ projectsScenario }) => {
  const { projects, lead, planId } = closeoutFor(projectsScenario);
  expect(await projects.getProjectCloseout({ ...lead, now: new Date('2026-02-21T11:00:00Z') }, { planId }))
    .toMatchObject({ ok: true, value: { status: 'open', missingDeliverableIndexes: [1], record: null } });
  expect(await projects.getProjectCloseout({
    ...lead, now: closeoutTime, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, { planId })).toEqual({ ok: false, error: { code: 'not_found' } });
});
