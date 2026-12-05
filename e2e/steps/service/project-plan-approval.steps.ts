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
