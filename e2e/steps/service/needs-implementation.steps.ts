import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { ProjectsScenario } from '../../support/projects-scenario';
import { Given, When, Then } from '../../support/fixtures';

const incompleteAcceptance = new WeakMap<ProjectsScenario, {
  projects: Awaited<ReturnType<ProjectsScenario['prepareAccounts']>>['projects'];
  planId: string;
  customer: ExecutionContext;
  lead: ExecutionContext;
  decisionTime: Date;
}>();
const unmetCriterion = 'The delivered guide does not include the required escalation contacts';
const onboardingUnmetCriterion = 'The onboarding checklist does not include the required escalation contacts';

function incompleteAcceptanceFor(scenario: ProjectsScenario) {
  const state = incompleteAcceptance.get(scenario);
  if (!state) throw new Error('Expected a delivered project result with an unmet criterion');
  return state;
}

Given('a customer finds a required acceptance criterion unmet in a delivered project result', async ({ projectsScenario }) => {
  const actors = await projectsScenario.prepareAccounts();
  const { workflow, projects, administrator, approver, lead } = actors;
  const action = 'projects.plan.approve';
  const group = await workflow.configureApprovalGroup(administrator, {
    name: 'Incomplete acceptance approvers', approverPrincipalIds: [approver.principal.id],
  });
  if (!group.ok) throw new Error('Expected a project plan approval group');
  expect(await workflow.configureApprovalPolicy(administrator, {
    action, expression: { allOf: [{ groupId: group.value.id, mode: 'oneOf' }] },
  })).toMatchObject({ ok: true });
  const planId = randomUUID();
  expect(await projects.submitProjectPlan(lead, {
    outcome: 'Deliver the customer support guide and onboarding checklist',
    deliverables: ['Customer support escalation guide', 'Customer support onboarding checklist'],
    milestones: [{ name: 'Guide and checklist delivered', targetDate: '2026-02-10' }],
    resourceNeeds: ['Two support specialists'],
    assumptions: ['Workspace access is already available'],
    planId,
    ownerPrincipalId: lead.principal.id,
    costEstimate: { amountMinor: 100_000, currency: 'USD' },
  })).toMatchObject({ ok: true });
  const requests = await workflow.listApprovalRequestsForSubject(approver, { action, subjectId: planId });
  if (!requests.ok || !requests.value[0]) throw new Error('Expected a project plan approval request');
  const approvalTime = new Date('2026-02-20T09:00:00Z');
  expect(await workflow.decideApprovalRequest({ ...approver, now: approvalTime }, {
    requestId: requests.value[0].id, decision: 'approved', reason: 'Plan approved',
  })).toMatchObject({ ok: true });
  await projectsScenario.applyApprovalDecision(planId, approvalTime);
  const customer: ExecutionContext = {
    ...actors.lead,
    principal: {
      ...actors.lead.principal,
      id: randomUUID(),
      permissions: ['projects.deliverable.accept'],
    },
  };
  const decisionTime = new Date('2026-02-21T10:00:00Z');
  incompleteAcceptance.set(projectsScenario, {
    decisionTime,
    projects, planId, customer, lead,
  });
});

When('the customer records the acceptance decision', async ({ projectsScenario }) => {
  const { projects, planId, customer, decisionTime } = incompleteAcceptanceFor(projectsScenario);
  expect(await projects.recordIncompleteProjectDeliverableAcceptance(
    { ...customer, now: decisionTime },
    { planId, deliverableIndex: 0, unmetCriterion },
  )).toMatchObject({ ok: true });
});

Then('the unmet criterion plus decision are visible to the project lead', async ({ projectsScenario }) => {
  const { projects, planId, lead, customer, decisionTime } = incompleteAcceptanceFor(projectsScenario);
  expect(await projects.getProjectDeliverableAcceptanceReview({ ...lead, now: decisionTime }, { planId, deliverableIndex: 0 }))
    .toMatchObject({
      ok: true,
      value: {
        decision: 'incomplete',
        unmetCriterion,
        actorPrincipalId: customer.principal.id,
        decidedAt: decisionTime,
      },
    });
});

Then('the deliverable remains pending acceptance until an authorized resolution is recorded', async ({ projectsScenario }) => {
  const { projects, planId, lead, customer, decisionTime } = incompleteAcceptanceFor(projectsScenario);
  expect(await projects.getProjectCloseout({ ...lead, now: decisionTime }, { planId }))
    .toMatchObject({
      ok: true,
      value: { status: 'open', missingDeliverableIndexes: [0, 1] },
    });

  const authorizedCustomer: ExecutionContext = {
    ...lead,
    principal: {
      ...lead.principal,
      id: randomUUID(),
      permissions: ['projects.deliverable.accept'],
    },
  };
  expect(await projects.acceptProjectDeliverable({ ...authorizedCustomer, now: decisionTime }, {
    planId, deliverableIndex: 0, evidence: 'Required escalation contacts were added and verified',
  })).toMatchObject({ ok: true, value: true });
  expect(await projects.getProjectCloseout({ ...lead, now: decisionTime }, { planId }))
    .toMatchObject({
      ok: true,
      value: { status: 'open', missingDeliverableIndexes: [1] },
    });

  const positiveAcceptanceTime = new Date(decisionTime.getTime() + 1_000);
  expect(await projects.acceptProjectDeliverable(
    { ...authorizedCustomer, now: positiveAcceptanceTime },
    { planId, deliverableIndex: 1, evidence: 'The onboarding checklist was delivered' },
  )).toMatchObject({ ok: true, value: true });
  expect(await projects.recordIncompleteProjectDeliverableAcceptance(
    { ...customer, now: decisionTime },
    { planId, deliverableIndex: 1, unmetCriterion: onboardingUnmetCriterion },
  )).toMatchObject({ ok: false, error: { code: 'conflict' } });
  expect(await projects.getProjectCloseout({ ...lead, now: positiveAcceptanceTime }, { planId }))
    .toMatchObject({
      ok: true,
      value: { status: 'open', missingDeliverableIndexes: [] },
    });
});
Given('I have a Wyatt account with a verified contact email address', async ({}) => {
  // Step: Given I have a Wyatt account with a verified contact email address
  // From: e2e/features/organizations/organization-creation.feature:7:5
  throw new Error("Needs implementation");
});

Given('I do not yet belong to a Wyatt organization', async ({}) => {
  // Step: And I do not yet belong to a Wyatt organization
  // From: e2e/features/organizations/organization-creation.feature:8:5
  throw new Error("Needs implementation");
});

Given('I have chosen to create an organization', async ({}) => {
  // Step: And I have chosen to create an organization
  // From: e2e/features/organizations/organization-creation.feature:9:5
  throw new Error("Needs implementation");
});

When('I select {string} as the organization type', async ({}, arg: string) => {
  // Step: When I select "For-profit business" as the organization type
  // From: e2e/features/organizations/organization-creation.feature:13:5
  throw new Error("Needs implementation");
});

Then('the form asks for the organization name and primary operating jurisdiction', async ({}) => {
  // Step: Then the form asks for the organization name and primary operating jurisdiction
  // From: e2e/features/organizations/organization-creation.feature:14:5
  throw new Error("Needs implementation");
});

Then('Wyatt explains that the workspace is distinct from a registered legal entity', async ({}) => {
  // Step: And Wyatt explains that the workspace is distinct from a registered legal entity
  // From: e2e/features/organizations/organization-creation.feature:15:5
  throw new Error("Needs implementation");
});

Then('the form lets me optionally identify the business structure as sole proprietorship, partnership, LLC, corporation, cooperative, or other', async ({}) => {
  // Step: And the form lets me optionally identify the business structure as sole proprietorship, partnership, LLC, corporation, cooperative, or other
  // From: e2e/features/organizations/organization-creation.feature:16:5
  throw new Error("Needs implementation");
});

Then('Wyatt explains that this selection does not register or verify the legal business', async ({}) => {
  // Step: And Wyatt explains that this selection does not register or verify the legal business
  // From: e2e/features/organizations/organization-creation.feature:17:5
  throw new Error("Needs implementation");
});

Then('Wyatt does not require an EIN or formation documents just to create a workspace', async ({}) => {
  // Step: And Wyatt does not require an EIN or formation documents just to create a workspace
  // From: e2e/features/organizations/organization-creation.feature:18:5
  throw new Error("Needs implementation");
});

When('I submit the required workspace details', async ({}) => {
  // Step: When I submit the required workspace details
  // From: e2e/features/organizations/organization-creation.feature:19:5
  throw new Error("Needs implementation");
});

Then('Wyatt creates the organization workspace', async ({}) => {
  // Step: Then Wyatt creates the organization workspace
  // From: e2e/features/organizations/organization-creation.feature:20:5
  throw new Error("Needs implementation");
});

Then('I become its initial administrator', async ({}) => {
  // Step: And I become its initial administrator
  // From: e2e/features/organizations/organization-creation.feature:21:5
  throw new Error("Needs implementation");
});

Then('the form lets me optionally identify its organizational form and tax-exemption status', async ({}) => {
  // Step: And the form lets me optionally identify its organizational form and tax-exemption status
  // From: e2e/features/organizations/organization-creation.feature:27:5
  throw new Error("Needs implementation");
});

Then('Wyatt explains that nonprofit organization and federal tax-exempt status are separate', async ({}) => {
  // Step: And Wyatt explains that nonprofit organization and federal tax-exempt status are separate
  // From: e2e/features/organizations/organization-creation.feature:28:5
  throw new Error("Needs implementation");
});

Then('Wyatt does not require an IRS determination letter just to create a workspace', async ({}) => {
  // Step: And Wyatt does not require an IRS determination letter just to create a workspace
  // From: e2e/features/organizations/organization-creation.feature:29:5
  throw new Error("Needs implementation");
});

Then('it lets me optionally provide an agency or department name', async ({}) => {
  // Step: And it lets me optionally provide an agency or department name
  // From: e2e/features/organizations/organization-creation.feature:38:5
  throw new Error("Needs implementation");
});

Then('Wyatt does not require a procurement identifier unless a contracting or billing feature needs it', async ({}) => {
  // Step: And Wyatt does not require a procurement identifier unless a contracting or billing feature needs it
  // From: e2e/features/organizations/organization-creation.feature:39:5
  throw new Error("Needs implementation");
});

Then('it asks me to describe the organization type', async ({}) => {
  // Step: And it asks me to describe the organization type
  // From: e2e/features/organizations/organization-creation.feature:48:5
  throw new Error("Needs implementation");
});

Then('Wyatt explains that additional legal or billing details may be needed for specific services', async ({}) => {
  // Step: And Wyatt explains that additional legal or billing details may be needed for specific services
  // From: e2e/features/organizations/organization-creation.feature:49:5
  throw new Error("Needs implementation");
});

Given('my organization is setting up a service such as payroll or tax reporting', async ({}) => {
  // Step: Given my organization is setting up a service such as payroll or tax reporting
  // From: e2e/features/organizations/organization-creation.feature:56:5
  throw new Error("Needs implementation");
});

When('that service requires additional legal or tax details for the organization\'s jurisdiction', async ({}) => {
  // Step: When that service requires additional legal or tax details for the organization's jurisdiction
  // From: e2e/features/organizations/organization-creation.feature:57:5
  throw new Error("Needs implementation");
});

Then('Wyatt explains why each additional field is needed', async ({}) => {
  // Step: Then Wyatt explains why each additional field is needed
  // From: e2e/features/organizations/organization-creation.feature:58:5
  throw new Error("Needs implementation");
});

Then('Wyatt collects only the fields required for that service and jurisdiction', async ({}) => {
  // Step: And Wyatt collects only the fields required for that service and jurisdiction
  // From: e2e/features/organizations/organization-creation.feature:59:5
  throw new Error("Needs implementation");
});

Then('Wyatt restricts access to sensitive tax and identity information', async ({}) => {
  // Step: And Wyatt restricts access to sensitive tax and identity information
  // From: e2e/features/organizations/organization-creation.feature:60:5
  throw new Error("Needs implementation");
});

Then('Wyatt does not infer worker classification from the organization type or a user\'s selection alone', async ({}) => {
  // Step: And Wyatt does not infer worker classification from the organization type or a user's selection alone
  // From: e2e/features/organizations/organization-creation.feature:61:5
  throw new Error("Needs implementation");
});

Given('a consumer identifies a qualifying billing error on a U.S. credit-card statement', async ({}) => {
  // Step: Given a consumer identifies a qualifying billing error on a U.S. credit-card statement
  // From: e2e/features/product-sales-customer-delivery/billing.feature:23:5
  throw new Error("Needs implementation");
});

When('the consumer sends a written notice to the issuer\'s billing-inquiry address within the applicable {int}-day period', async ({}, arg: number) => {
  // Step: When the consumer sends a written notice to the issuer's billing-inquiry address within the applicable 60-day period
  // From: e2e/features/product-sales-customer-delivery/billing.feature:24:5
  throw new Error("Needs implementation");
});

Then('the issuer follows the applicable acknowledgment, plus investigation duties', async ({}) => {
  // Step: Then the issuer follows the applicable acknowledgment, plus investigation duties
  // From: e2e/features/product-sales-customer-delivery/billing.feature:25:5
  throw new Error("Needs implementation");
});

Then('the consumer can identify undisputed amounts that remain payable', async ({}) => {
  // Step: And the consumer can identify undisputed amounts that remain payable
  // From: e2e/features/product-sales-customer-delivery/billing.feature:26:5
  throw new Error("Needs implementation");
});

Given('a customer uses a keyboard with a screen reader to submit a support request', async ({}) => {
  // Step: Given a customer uses a keyboard with a screen reader to submit a support request
  // From: e2e/features/product-sales-customer-delivery/customer-support.feature:23:5
  throw new Error("Needs implementation");
});

Given('a required field is incomplete', async ({}) => {
  // Step: And a required field is incomplete
  // From: e2e/features/product-sales-customer-delivery/customer-support.feature:24:5
  throw new Error("Needs implementation");
});

When('the customer attempts to submit the request', async ({}) => {
  // Step: When the customer attempts to submit the request
  // From: e2e/features/product-sales-customer-delivery/customer-support.feature:25:5
  throw new Error("Needs implementation");
});

Then('the form identifies the incomplete field in text, then associates the error with that field', async ({}) => {
  // Step: Then the form identifies the incomplete field in text, then associates the error with that field
  // From: e2e/features/product-sales-customer-delivery/customer-support.feature:26:5
  throw new Error("Needs implementation");
});

Then('focus or a status message makes the error available to assistive technology', async ({}) => {
  // Step: And focus or a status message makes the error available to assistive technology
  // From: e2e/features/product-sales-customer-delivery/customer-support.feature:27:5
  throw new Error("Needs implementation");
});

Given('a customer needs to ask about an order using assistive technology', async ({}) => {
  // Step: Given a customer needs to ask about an order using assistive technology
  // From: e2e/features/product-sales-customer-delivery/customer.feature:22:5
  throw new Error("Needs implementation");
});

When('the customer completes the request form by keyboard', async ({}) => {
  // Step: When the customer completes the request form by keyboard
  // From: e2e/features/product-sales-customer-delivery/customer.feature:23:5
  throw new Error("Needs implementation");
});

Then('the field labels, plus instructions, identify the information requested', async ({}) => {
  // Step: Then the field labels, plus instructions, identify the information requested
  // From: e2e/features/product-sales-customer-delivery/customer.feature:24:5
  throw new Error("Needs implementation");
});

Then('any error identifies the field, then explains how to correct it', async ({}) => {
  // Step: And any error identifies the field, then explains how to correct it
  // From: e2e/features/product-sales-customer-delivery/customer.feature:25:5
  throw new Error("Needs implementation");
});

Then('the customer can perceive the submission confirmation', async ({}) => {
  // Step: And the customer can perceive the submission confirmation
  // From: e2e/features/product-sales-customer-delivery/customer.feature:26:5
  throw new Error("Needs implementation");
});

Given('a consumer has a U.S. merchandise order that cannot ship by the applicable deadline', async ({}) => {
  // Step: Given a consumer has a U.S. merchandise order that cannot ship by the applicable deadline
  // From: e2e/features/product-sales-customer-delivery/customer.feature:31:5
  throw new Error("Needs implementation");
});

When('the consumer cancels instead of consenting to the revised shipment date', async ({}) => {
  // Step: When the consumer cancels instead of consenting to the revised shipment date
  // From: e2e/features/product-sales-customer-delivery/customer.feature:32:5
  throw new Error("Needs implementation");
});

Then('the seller records the cancellation; the consumer receives a prompt refund under the applicable rule', async ({}) => {
  // Step: Then the seller records the cancellation; the consumer receives a prompt refund under the applicable rule
  // From: e2e/features/product-sales-customer-delivery/customer.feature:33:5
  throw new Error("Needs implementation");
});

Given('a U.S. seller accepted a consumer merchandise order with an applicable shipment deadline', async ({}) => {
  // Step: Given a U.S. seller accepted a consumer merchandise order with an applicable shipment deadline
  // From: e2e/features/product-sales-customer-delivery/sales.feature:31:5
  throw new Error("Needs implementation");
});

Given('the seller cannot ship by that deadline', async ({}) => {
  // Step: And the seller cannot ship by that deadline
  // From: e2e/features/product-sales-customer-delivery/sales.feature:32:5
  throw new Error("Needs implementation");
});

When('the seller notifies the consumer of the delay', async ({}) => {
  // Step: When the seller notifies the consumer of the delay
  // From: e2e/features/product-sales-customer-delivery/sales.feature:33:5
  throw new Error("Needs implementation");
});

Then('the notice states a revised shipment date, giving the consumer a way to consent to the delay or cancel', async ({}) => {
  // Step: Then the notice states a revised shipment date, giving the consumer a way to consent to the delay or cancel
  // From: e2e/features/product-sales-customer-delivery/sales.feature:34:5
  throw new Error("Needs implementation");
});

Then('a cancellation results in a prompt refund under the applicable rule', async ({}) => {
  // Step: And a cancellation results in a prompt refund under the applicable rule
  // From: e2e/features/product-sales-customer-delivery/sales.feature:35:5
  throw new Error("Needs implementation");
});





const projectTaskAssignments = new WeakMap<ProjectsScenario, Awaited<ReturnType<ProjectsScenario['prepareAccounts']>> & {
  planId: string;
  unrelatedPlanId: string;
  taskId: string;
  memberPrincipalId: ExecutionContext['principal']['id'];
  ownerRole: string;
  startDate: string;
  endDate: string;
}>();

const projectTaskOwnerRole = 'support specialist';
const projectTaskStartDate = '2026-03-02';
const projectTaskEndDate = '2026-03-03';

function projectTaskAssignmentFor(scenario: ProjectsScenario) {
  const state = projectTaskAssignments.get(scenario);
  if (!state) throw new Error('Expected an approved project plan and task assignment');
  return state;
}

Given('a project task has an owner role, effort estimate', async ({ projectsScenario }) => {
  const actors = await projectsScenario.prepareAccounts();
  const { projects, workflow, administrator, approver, lead } = actors;
  const action = 'projects.plan.approve';
  const group = await workflow.configureApprovalGroup(administrator, {
    name: 'Project task assignment approvers', approverPrincipalIds: [approver.principal.id],
  });
  if (!group.ok) throw new Error('Expected a project plan approval group');
  expect(await workflow.configureApprovalPolicy(administrator, {
    action, expression: { allOf: [{ groupId: group.value.id, mode: 'oneOf' }] },
  })).toMatchObject({ ok: true });
  const approvePlan = async (planId: string) => {
    expect(await projects.submitProjectPlan(lead, {
      outcome: 'Deliver the customer support guide',
      deliverables: ['Customer support escalation guide'],
      milestones: [{ name: 'Guide delivered', targetDate: '2026-03-10' }],
      resourceNeeds: [projectTaskOwnerRole],
      assumptions: ['Workspace access is available'],
      planId,
      ownerPrincipalId: lead.principal.id,
      costEstimate: { amountMinor: 100_000, currency: 'USD' },
    })).toMatchObject({ ok: true });
    const requests = await workflow.listApprovalRequestsForSubject(approver, { action, subjectId: planId });
    if (!requests.ok || !requests.value[0]) throw new Error('Expected a project plan approval request');
    const approvalTime = new Date('2026-02-20T09:00:00Z');
    expect(await workflow.decideApprovalRequest({ ...approver, now: approvalTime }, {
      requestId: requests.value[0].id, decision: 'approved', reason: 'Scope and capacity confirmed',
    })).toMatchObject({ ok: true });
    await projectsScenario.applyApprovalDecision(planId, approvalTime);
  };
  const planId = randomUUID();
  await approvePlan(planId);
  const approvedLead = { ...lead, now: new Date('2026-02-20T09:00:00Z') };
  const taskId = randomUUID();
  const memberPrincipalId = 'member:opaque-principal' as ExecutionContext['principal']['id'];
  const task = {
    taskId, planId, title: 'Prepare the customer support guide',
    ownerRole: projectTaskOwnerRole, estimatedEffortHours: 12,
    startDate: projectTaskStartDate, endDate: projectTaskEndDate,
  };
  expect(await projects.recordProjectTask(approvedLead, task)).toMatchObject({ ok: true });
  expect(await projects.recordProjectTask(approvedLead, task)).toMatchObject({ ok: true });
  expect(await projects.recordProjectTask(approvedLead, {
    ...task, taskId: randomUUID(), ownerRole: 'unapproved specialist',
  })).toMatchObject({ ok: false, error: { code: 'conflict' } });
  const unrelatedPlanId = randomUUID();
  await approvePlan(unrelatedPlanId);
  projectTaskAssignments.set(projectsScenario, {
    ...actors, lead: approvedLead, planId, unrelatedPlanId, taskId, memberPrincipalId,
    ownerRole: projectTaskOwnerRole,
    startDate: projectTaskStartDate, endDate: projectTaskEndDate,
  });
});

Given('the task has a planned date range', async ({ projectsScenario }) => {
  const state = projectTaskAssignmentFor(projectsScenario);
  expect(state).toMatchObject({ startDate: projectTaskStartDate, endDate: projectTaskEndDate });
});

Given('a team member has confirmed capacity during that range', async ({ projectsScenario }) => {
  const state = projectTaskAssignmentFor(projectsScenario);
  const member = {
    ...state.lead,
    principal: { id: state.memberPrincipalId, kind: 'user' as const, permissions: ['projects.capacity.confirm'] },
  };
  expect(await state.projects.confirmProjectMemberCapacity(member, {
    planId: state.unrelatedPlanId, memberPrincipalId: state.memberPrincipalId,
    ownerRole: state.ownerRole, startDate: '2026-03-01', endDate: '2026-03-05', capacityHours: 16,
  })).toMatchObject({ ok: true });
  expect(await state.projects.confirmProjectMemberCapacity(member, {
    planId: state.planId, memberPrincipalId: state.memberPrincipalId,
    ownerRole: 'unapproved specialist', startDate: '2026-03-01',
    endDate: '2026-03-05', capacityHours: 16,
  })).toMatchObject({ ok: false, error: { code: 'conflict' } });
  expect(await state.projects.confirmProjectMemberCapacity(member, {
    planId: randomUUID(), memberPrincipalId: state.memberPrincipalId,
    ownerRole: state.ownerRole, startDate: '2026-03-01', endDate: '2026-03-05', capacityHours: 16,
  })).toMatchObject({ ok: false, error: { code: 'not_found' } });
  expect(await state.projects.assignProjectTask(state.lead, {
    taskId: state.taskId, memberPrincipalId: state.memberPrincipalId,
  })).toMatchObject({ ok: false, error: { code: 'conflict' } });
  expect(await state.projects.confirmProjectMemberCapacity(member, {
    planId: state.planId, memberPrincipalId: state.memberPrincipalId,
    ownerRole: state.ownerRole, startDate: '2026-03-01', endDate: '2026-03-05', capacityHours: 16,
  })).toMatchObject({ ok: true });
});

When('the project lead assigns the task to that team member', async ({ projectsScenario }) => {
  const state = projectTaskAssignmentFor(projectsScenario);
  const assignment = { taskId: state.taskId, memberPrincipalId: state.memberPrincipalId };
  expect(await state.projects.assignProjectTask(state.lead, assignment)).toMatchObject({ ok: true });
  expect(await state.projects.assignProjectTask(state.lead, assignment)).toMatchObject({ ok: true });
});

Then('the team member can see the task, expected effort', async ({ projectsScenario }) => {
  const state = projectTaskAssignmentFor(projectsScenario);
  const member = {
    ...state.lead,
    principal: { id: state.memberPrincipalId, kind: 'user' as const, permissions: ['projects.task.read'] },
  };
  expect(await state.projects.getProjectTask(member, { taskId: state.taskId })).toMatchObject({
    ok: true, value: { taskId: state.taskId, title: 'Prepare the customer support guide', estimatedEffortHours: 12 },
  });
});

Then('the member can see the dates', async ({ projectsScenario }) => {
  const state = projectTaskAssignmentFor(projectsScenario);
  const member = {
    ...state.lead,
    principal: { id: state.memberPrincipalId, kind: 'user' as const, permissions: ['projects.task.read'] },
  };
  expect(await state.projects.getProjectTask(member, { taskId: state.taskId })).toMatchObject({
    ok: true, value: { startDate: state.startDate, endDate: state.endDate },
  });
});

Then('the project plan reflects the assigned capacity', async ({ projectsScenario }) => {
  const state = projectTaskAssignmentFor(projectsScenario);
  expect(await state.projects.getProjectPlanTaskAssignments(state.lead, { planId: state.planId })).toMatchObject({
    ok: true,
    value: [{
      taskId: state.taskId, memberPrincipalId: state.memberPrincipalId,
      estimatedEffortHours: 12, confirmedCapacityHours: 16,
      startDate: state.startDate, endDate: state.endDate,
    }],
  });
});

const projectResourceConflicts = new WeakMap<ProjectsScenario, {
  projects: Awaited<ReturnType<ProjectsScenario['prepareAccounts']>>['projects'];
  lead: Awaited<ReturnType<ProjectsScenario['prepareAccounts']>>['lead'];
  memberPrincipalId: ExecutionContext['principal']['id'];
  firstTaskId: string;
  secondTaskId: string;
}>();
const projectResourceConflictResults = new WeakMap<ProjectsScenario, unknown>();

Given('a team member is already committed beyond their recorded capacity for the same period', async ({ projectsScenario }) => {
  const actors = await projectsScenario.prepareAccounts();
  const { projects, workflow, administrator, approver, lead } = actors;
  const action = 'projects.plan.approve';
  const group = await workflow.configureApprovalGroup(administrator, {
    name: 'Resource conflict approvers', approverPrincipalIds: [approver.principal.id],
  });
  if (!group.ok) throw new Error('Expected a project plan approval group');
  expect(await workflow.configureApprovalPolicy(administrator, {
    action, expression: { allOf: [{ groupId: group.value.id, mode: 'oneOf' }] },
  })).toMatchObject({ ok: true });
  const planId = randomUUID();
  expect(await projects.submitProjectPlan(lead, {
    outcome: 'Deliver the customer support guide',
    deliverables: ['Customer support escalation guide'],
    milestones: [{ name: 'Guide delivered', targetDate: '2026-03-10' }],
    resourceNeeds: ['support specialist'],
    assumptions: ['Workspace access is available'],
    planId, ownerPrincipalId: lead.principal.id,
    costEstimate: { amountMinor: 100_000, currency: 'USD' },
  })).toMatchObject({ ok: true });
  const requests = await workflow.listApprovalRequestsForSubject(approver, { action, subjectId: planId });
  if (!requests.ok || !requests.value[0]) throw new Error('Expected a project plan approval request');
  const approvalTime = new Date('2026-02-20T09:00:00Z');
  expect(await workflow.decideApprovalRequest({ ...approver, now: approvalTime }, {
    requestId: requests.value[0].id, decision: 'approved', reason: 'Scope and capacity confirmed',
  })).toMatchObject({ ok: true });
  await projectsScenario.applyApprovalDecision(planId, approvalTime);
  const approvedLead = { ...lead, now: approvalTime };
  const memberPrincipalId = 'member:opaque-principal' as ExecutionContext['principal']['id'];
  const firstTaskId = randomUUID();
  const secondTaskId = randomUUID();
  for (const task of [
    { taskId: firstTaskId, title: 'Prepare the customer support guide', estimatedEffortHours: 12 },
    { taskId: secondTaskId, title: 'Review the customer support guide', estimatedEffortHours: 8 },
  ]) {
    expect(await projects.recordProjectTask(approvedLead, {
      ...task, planId, ownerRole: 'support specialist',
      startDate: '2026-03-02', endDate: '2026-03-03',
    })).toMatchObject({ ok: true });
  }
  const member = {
    ...approvedLead,
    principal: { id: memberPrincipalId, kind: 'user' as const, permissions: ['projects.capacity.confirm'] },
  };
  expect(await projects.confirmProjectMemberCapacity(member, {
    planId, memberPrincipalId, ownerRole: 'support specialist',
    startDate: '2026-03-02', endDate: '2026-03-03', capacityHours: 16,
  })).toMatchObject({ ok: true });
  expect(await projects.assignProjectTask(approvedLead, {
    taskId: firstTaskId, memberPrincipalId,
  })).toMatchObject({ ok: true });
  projectResourceConflicts.set(projectsScenario, {
    projects, lead: approvedLead, memberPrincipalId, firstTaskId, secondTaskId,
  });
});

When('the project lead requests that team member for another project task', async ({ projectsScenario }) => {
  const state = projectResourceConflicts.get(projectsScenario);
  if (!state) throw new Error('Expected prepared project resource conflict');
  const conflict = await state.projects.assignProjectTask(state.lead, {
    taskId: state.secondTaskId, memberPrincipalId: state.memberPrincipalId,
  });
  projectResourceConflictResults.set(projectsScenario, conflict);
});

Then('the capacity conflict is visible before the assignment is confirmed', async ({ projectsScenario }) => {
  const state = projectResourceConflicts.get(projectsScenario);
  if (!state) throw new Error('Expected prepared project resource conflict');
  expect(projectResourceConflictResults.get(projectsScenario)).toMatchObject({ ok: false, error: { code: 'conflict' } });
});

Then('the project lead can leave the assignment pending or seek an authorized reallocation', async ({ projectsScenario }) => {
  const state = projectResourceConflicts.get(projectsScenario);
  if (!state) throw new Error('Expected prepared project resource conflict');
  const lead = {
    ...state.lead,
    principal: { ...state.lead.principal, permissions: ['projects.plan.submit', 'projects.task.read'] },
  };
  expect(await state.projects.getProjectTask(lead, { taskId: state.secondTaskId })).toMatchObject({
    ok: true, value: { taskId: state.secondTaskId, assignedMemberPrincipalId: null },
  });
});
type ProjectTaskReforecastState = Awaited<ReturnType<ProjectsScenario['prepareAccounts']>> & {
  planId: string;
  taskId: string;
  approvalTime: Date;
  ownerRole: string;
  taskOwner: ExecutionContext;
  originalEndDate: string;
  forecastCompletionDate: string;
  linkedMilestoneDate: string;
  unrelatedMilestoneDate: string;
  unlinkedTaskId: string;
};

const projectTaskReforecast = new WeakMap<ProjectsScenario, ProjectTaskReforecastState>();

function projectTaskReforecastFor(scenario: ProjectsScenario) {
  const state = projectTaskReforecast.get(scenario);
  if (!state) throw new Error('Expected an approved plan with a delayed project task');
  return state;
}

Given('a task owner reports that a dependency delay changes the forecast completion date', async ({ projectsScenario }) => {
  const actors = await projectsScenario.prepareAccounts();
  const { projects, workflow, administrator, approver, lead } = actors;
  const approvalAction = 'projects.plan.approve';
  const group = await workflow.configureApprovalGroup(administrator, {
    name: 'Reforecast plan approvers', approverPrincipalIds: [approver.principal.id],
  });
  if (!group.ok) throw new Error('Expected a project plan approval group');
  expect(await workflow.configureApprovalPolicy(administrator, {
    action: approvalAction, expression: { allOf: [{ groupId: group.value.id, mode: 'oneOf' }] },
  })).toMatchObject({ ok: true });
  const planId = randomUUID();
  const linkedMilestoneDate = '2026-03-10';
  const unrelatedMilestoneDate = '2026-03-20';
  const ownerRole = 'support specialist';
  expect(await projects.submitProjectPlan(lead, {
    outcome: 'Deliver the customer support guide',
    deliverables: ['Customer support escalation guide'],
    milestones: [
      { name: 'Guide delivered', targetDate: linkedMilestoneDate },
      { name: 'Unrelated training completed', targetDate: unrelatedMilestoneDate },
    ],
    resourceNeeds: [ownerRole, 'project coordinator'],
    assumptions: ['Workspace access is available'],
    planId,
    ownerPrincipalId: lead.principal.id,
    costEstimate: { amountMinor: 100_000, currency: 'USD' },
  })).toMatchObject({ ok: true });
  const requests = await workflow.listApprovalRequestsForSubject(approver, { action: approvalAction, subjectId: planId });
  if (!requests.ok || !requests.value[0]) throw new Error('Expected a project plan approval request');
  const approvalTime = new Date('2026-02-20T09:00:00Z');
  expect(await workflow.decideApprovalRequest({ ...approver, now: approvalTime }, {
    requestId: requests.value[0].id, decision: 'approved', reason: 'Scope and capacity confirmed',
  })).toMatchObject({ ok: true });
  await projectsScenario.applyApprovalDecision(planId, approvalTime);

  const taskId = randomUUID();
  const unlinkedTaskId = randomUUID();
  const originalEndDate = '2026-03-03';
  const approvedLead = {
    ...lead,
    now: approvalTime,
    principal: { ...lead.principal, permissions: [...lead.principal.permissions, 'projects.task.read'] },
  };
  const taskOwner = {
    ...approvedLead,
    principal: {
      id: randomUUID() as ExecutionContext['principal']['id'],
      kind: 'user' as const,
      permissions: ['projects.capacity.confirm', 'projects.task.report_delay'],
    },
  };
  const invalidTaskId = randomUUID();
  expect(await projects.recordProjectTask(approvedLead, {
    taskId: invalidTaskId, planId, title: 'Prepare an out-of-plan task',
    ownerRole, estimatedEffortHours: 12,
    startDate: '2026-03-02', endDate: originalEndDate, milestoneIndex: 2,
  })).toMatchObject({ ok: false, error: { code: 'invalid_input' } });
  expect(await projects.getProjectTask(approvedLead, { taskId: invalidTaskId }))
    .toMatchObject({ ok: false, error: { code: 'not_found' } });
  expect(await projects.confirmProjectMemberCapacity(taskOwner, {
    planId, memberPrincipalId: taskOwner.principal.id, ownerRole,
    startDate: '2026-03-02', endDate: originalEndDate, capacityHours: 16,
  })).toMatchObject({ ok: true });
  expect(await projects.recordProjectTask(approvedLead, {
    taskId, planId, title: 'Prepare the customer support guide',
    ownerRole, estimatedEffortHours: 12,
    startDate: '2026-03-02', endDate: originalEndDate, milestoneIndex: 0,
  })).toMatchObject({ ok: true });
  expect(await projects.recordProjectTask(approvedLead, {
    taskId: unlinkedTaskId, planId, title: 'Review the customer support guide',
    ownerRole, estimatedEffortHours: 4,
    startDate: '2026-03-02', endDate: originalEndDate,
  })).toMatchObject({ ok: true });
  expect(await projects.assignProjectTask(approvedLead, {
    taskId, memberPrincipalId: taskOwner.principal.id,
  })).toMatchObject({ ok: true });
  expect(await projects.assignProjectTask(approvedLead, {
    taskId: unlinkedTaskId, memberPrincipalId: taskOwner.principal.id,
  })).toMatchObject({ ok: true });
  const forecastCompletionDate = '2026-03-17';
  const reportTime = new Date('2026-02-20T09:30:00Z');
  const reportingTaskOwner = { ...taskOwner, now: reportTime };
  const preAssignmentTaskOwner = { ...taskOwner, now: new Date('2026-02-20T08:59:00Z') };
  expect(await projects.reportProjectTaskDelay(preAssignmentTaskOwner, {
    taskId, forecastCompletionDate,
  })).toMatchObject({ ok: false, error: { code: 'conflict' } });
  expect(await projects.getProjectTaskForecastReview({ ...approvedLead, now: reportTime }, { taskId }))
    .toMatchObject({ ok: false, error: { code: 'not_found' } });
  expect(await projects.reportProjectTaskDelay(reportingTaskOwner, {
    taskId, forecastCompletionDate: originalEndDate,
  })).toMatchObject({ ok: false, error: { code: 'invalid_input' } });
  expect(await projects.reportProjectTaskDelay(reportingTaskOwner, {
    taskId, forecastCompletionDate: '2026-03-02',
  })).toMatchObject({ ok: false, error: { code: 'invalid_input' } });
  const otherTaskReporter = {
    ...taskOwner,
    principal: { ...taskOwner.principal, id: approver.principal.id },
  };
  expect(await projects.reportProjectTaskDelay({ ...otherTaskReporter, now: reportTime }, {
    taskId, forecastCompletionDate,
  })).toMatchObject({ ok: false, error: { code: 'forbidden' } });
  expect(await projects.reportProjectTaskDelay(reportingTaskOwner, { taskId, forecastCompletionDate }))
    .toMatchObject({ ok: true });
  expect(await projects.reportProjectTaskDelay(reportingTaskOwner, {
    taskId: unlinkedTaskId, forecastCompletionDate,
  })).toMatchObject({ ok: true });
  projectTaskReforecast.set(projectsScenario, {
    ...actors, lead: approvedLead, taskOwner,
    planId, taskId, unlinkedTaskId, ownerRole, originalEndDate, approvalTime,
    forecastCompletionDate, linkedMilestoneDate, unrelatedMilestoneDate,
  });
});

When('the project lead records the revised forecast', async ({ projectsScenario }) => {
  const state = projectTaskReforecastFor(projectsScenario);
  expect(await state.projects.acknowledgeProjectTaskForecast(
    { ...state.lead, now: new Date('2026-02-20T09:15:00Z') }, {
      taskId: state.taskId, forecastCompletionDate: state.forecastCompletionDate,
    },
  )).toMatchObject({ ok: false, error: { code: 'conflict' } });
  expect(await state.projects.acknowledgeProjectTaskForecast(
    { ...state.lead, now: new Date('2026-02-20T09:45:00Z') }, {
      taskId: state.taskId, forecastCompletionDate: state.forecastCompletionDate,
    },
  )).toMatchObject({ ok: true });
  const otherPlanSubmitter = {
    ...state.lead,
    principal: { ...state.lead.principal, id: state.approver.principal.id },
  };
  expect(await state.projects.acknowledgeProjectTaskForecast(
    { ...otherPlanSubmitter, now: new Date('2026-02-20T09:46:00Z') },
    { taskId: state.taskId, forecastCompletionDate: state.forecastCompletionDate },
  )).toMatchObject({ ok: false, error: { code: 'forbidden' } });
  expect(await state.projects.getProjectTaskForecastReview(
    { ...otherPlanSubmitter, now: new Date('2026-02-20T09:46:00Z') },
    { taskId: state.taskId },
  )).toMatchObject({ ok: false, error: { code: 'forbidden' } });
  const reportAfterNow = '2026-03-17';
  expect(await state.projects.reportProjectTaskDelay(
    { ...state.taskOwner, now: new Date('2026-03-18T00:00:00Z') },
    { taskId: state.taskId, forecastCompletionDate: reportAfterNow },
  )).toMatchObject({ ok: false, error: { code: 'invalid_input' } });
  expect(await state.projects.getProjectTaskForecastReview(
    { ...state.lead, now: new Date('2026-03-18T00:05:00Z') }, { taskId: state.taskId },
  )).toMatchObject({ ok: true, value: { forecastCompletionDate: state.forecastCompletionDate } });
  expect(await state.projects.acknowledgeProjectTaskForecast(
    { ...state.lead, now: new Date('2026-02-20T09:40:00Z') }, {
      taskId: state.taskId, forecastCompletionDate: state.forecastCompletionDate,
    },
  )).toMatchObject({ ok: false, error: { code: 'conflict' } });
  expect(await state.projects.acknowledgeProjectTaskForecast(
    { ...state.lead, now: new Date('2026-02-20T09:45:00Z') }, {
      taskId: state.unlinkedTaskId, forecastCompletionDate: state.forecastCompletionDate,
    },
  )).toMatchObject({ ok: true });
});

Then('affected milestones are marked for review', async ({ projectsScenario }) => {
  const state = projectTaskReforecastFor(projectsScenario);
  expect(await state.projects.getProjectTaskForecastReview(
    { ...state.lead, now: new Date('2026-02-20T08:00:00Z') }, { taskId: state.taskId },
  )).toMatchObject({ ok: false, error: { code: 'not_found' } });
  expect(await state.projects.getProjectTaskForecastReview(
    { ...state.lead, now: new Date('2026-02-20T09:35:00Z') }, { taskId: state.taskId },
  )).toMatchObject({ ok: false, error: { code: 'conflict' } });
  expect(await state.projects.getProjectTaskForecastReview(
    { ...state.lead, now: new Date('2026-02-20T09:50:00Z') }, { taskId: state.taskId },
  )).toMatchObject({
      ok: true,
      value: {
        forecastCompletionDate: state.forecastCompletionDate,
        milestones: [{ name: 'Guide delivered', targetDate: state.linkedMilestoneDate, needsReview: true }],
      },
    });
  expect(await state.projects.getProjectTask(
    { ...state.lead, now: new Date('2026-02-20T09:50:00Z') }, { taskId: state.unlinkedTaskId },
  )).toMatchObject({ ok: true, value: { milestoneIndex: null } });
  expect(await state.projects.getProjectTaskForecastReview(
    { ...state.lead, now: new Date('2026-02-20T09:50:00Z') }, { taskId: state.unlinkedTaskId },
  )).toMatchObject({ ok: true, value: { milestones: [] } });
});

Then('capacity needs are marked for review', async ({ projectsScenario }) => {
  const state = projectTaskReforecastFor(projectsScenario);
  expect(await state.projects.getProjectTaskForecastReview(
    { ...state.lead, now: new Date('2026-02-20T09:50:00Z') }, { taskId: state.taskId },
  ))
    .toMatchObject({
      ok: true,
      value: { capacityNeeds: [{ ownerRole: state.ownerRole, needsReview: true }] },
    });
});

Then('the original plan remains distinguishable from the forecast', async ({ projectsScenario }) => {
  const state = projectTaskReforecastFor(projectsScenario);
  expect(await state.projects.getProjectTask(state.lead, { taskId: state.taskId }))
    .toMatchObject({ ok: true, value: { endDate: state.originalEndDate } });
  expect(await state.projects.getProjectPlanForReview(
    { ...state.approver, now: state.approvalTime }, { planId: state.planId },
  ))
    .toMatchObject({
      ok: true,
      value: {
        status: 'approved',
        milestones: [
          { name: 'Guide delivered', targetDate: state.linkedMilestoneDate },
          { name: 'Unrelated training completed', targetDate: state.unrelatedMilestoneDate },
        ],
      },
    });

  expect(await state.projects.reportProjectTaskDelay(
    { ...state.taskOwner, now: new Date('2026-02-20T09:40:00Z') },
    { taskId: state.taskId, forecastCompletionDate: '2026-03-18' },
  )).toMatchObject({ ok: false, error: { code: 'conflict' } });
  expect(await state.projects.getProjectTaskForecastReview(
    { ...state.lead, now: new Date('2026-02-20T09:50:00Z') }, { taskId: state.taskId },
  )).toMatchObject({ ok: true, value: { forecastCompletionDate: state.forecastCompletionDate } });
  expect(await state.projects.reportProjectTaskDelay(
    { ...state.taskOwner, now: new Date('2026-02-20T10:00:00Z') },
    { taskId: state.taskId, forecastCompletionDate: state.forecastCompletionDate },
  )).toMatchObject({ ok: true });
  expect(await state.projects.getProjectTaskForecastReview(
    { ...state.lead, now: new Date('2026-02-20T09:55:00Z') }, { taskId: state.taskId },
  )).toMatchObject({ ok: true, value: { forecastCompletionDate: state.forecastCompletionDate } });
  expect(await state.projects.acknowledgeProjectTaskForecast(
    { ...state.lead, now: new Date('2026-02-20T10:05:00Z') }, {
      taskId: state.taskId, forecastCompletionDate: state.forecastCompletionDate,
    },
  )).toMatchObject({ ok: true });
  expect(await state.projects.getProjectTaskForecastReview(
    { ...state.lead, now: new Date('2026-02-20T09:55:00Z') }, { taskId: state.taskId },
  )).toMatchObject({ ok: true, value: { forecastCompletionDate: state.forecastCompletionDate } });
  const revisedForecastCompletionDate = '2026-03-20';
  const laterReportTime = new Date('2026-02-20T10:30:00Z');
  expect(await state.projects.reportProjectTaskDelay({ ...state.taskOwner, now: laterReportTime }, {
    taskId: state.taskId, forecastCompletionDate: revisedForecastCompletionDate,
  })).toMatchObject({ ok: true });
  expect(await state.projects.getProjectTaskForecastReview(
    { ...state.lead, now: new Date('2026-02-20T09:55:00Z') }, { taskId: state.taskId },
  )).toMatchObject({ ok: true, value: { forecastCompletionDate: state.forecastCompletionDate } });
  expect(await state.projects.getProjectTaskForecastReview(
    { ...state.lead, now: new Date('2026-02-20T10:35:00Z') }, { taskId: state.taskId },
  )).toMatchObject({ ok: false, error: { code: 'conflict' } });
  expect(await state.projects.acknowledgeProjectTaskForecast(
    { ...state.lead, now: new Date('2026-02-20T10:40:00Z') }, {
      taskId: state.taskId, forecastCompletionDate: state.forecastCompletionDate,
    },
  )).toMatchObject({ ok: false, error: { code: 'conflict' } });
  expect(await state.projects.acknowledgeProjectTaskForecast(
    { ...state.lead, now: new Date('2026-02-20T10:45:00Z') }, {
      taskId: state.taskId, forecastCompletionDate: revisedForecastCompletionDate,
    },
  )).toMatchObject({ ok: true });
  expect(await state.projects.getProjectTaskForecastReview(
    { ...state.lead, now: new Date('2026-02-20T10:50:00Z') }, { taskId: state.taskId },
  )).toMatchObject({ ok: true, value: { forecastCompletionDate: revisedForecastCompletionDate } });
  expect(await state.projects.reportProjectTaskDelay(
    { ...state.taskOwner, now: new Date('2026-02-20T09:50:00Z') },
    { taskId: state.taskId, forecastCompletionDate: state.forecastCompletionDate },
  )).toMatchObject({ ok: false, error: { code: 'conflict' } });
  expect(await state.projects.getProjectTaskForecastReview(
    { ...state.lead, now: new Date('2026-02-20T10:50:00Z') }, { taskId: state.taskId },
  )).toMatchObject({ ok: true, value: { forecastCompletionDate: revisedForecastCompletionDate } });
});


type ProjectExternalCapacityState = Awaited<ReturnType<ProjectsScenario['prepareAccounts']>> & {
  projectLead: ExecutionContext;
  planId: string;
  taskId: string;
  item: string;
  purpose: string;
  requestedDeliveryDate: string;
  workSite?: string;
  request?: unknown;
};

const projectExternalCapacity = new WeakMap<ProjectsScenario, ProjectExternalCapacityState>();

function projectExternalCapacityFor(scenario: ProjectsScenario) {
  const state = projectExternalCapacity.get(scenario);
  if (!state) throw new Error('Expected a project task requiring external specialist capacity');
  return state;
}

Given('a project requires specialist work', async ({ projectsScenario }) => {
  const actors = await projectsScenario.prepareAccounts();
  const { projects, workflow, administrator, approver, lead } = actors;
  const action = 'projects.plan.approve';
  const planId = randomUUID();
  const taskId = randomUUID();
  const approvalTime = new Date('2026-02-20T09:00:00Z');
  const projectLead: ExecutionContext = {
    ...lead,
    principal: {
      ...lead.principal,
      permissions: [...lead.principal.permissions, 'projects.task.read', 'procurement.request.create'],
    },
    now: approvalTime,
  };
  const group = await workflow.configureApprovalGroup(administrator, {
    name: 'External specialist capacity approvers',
    approverPrincipalIds: [approver.principal.id],
  });
  if (!group.ok) throw new Error('Expected a project plan approval group');
  expect(await workflow.configureApprovalPolicy(administrator, {
    action, expression: { allOf: [{ groupId: group.value.id, mode: 'oneOf' }] },
  })).toMatchObject({ ok: true });
  expect(await projects.submitProjectPlan(lead, {
    planId,
    outcome: 'Deliver the network verification',
    deliverables: ['Complete specialist network verification'],
    ownerPrincipalId: lead.principal.id,
    milestones: [{ name: 'Network verification complete', targetDate: projectTaskEndDate }],
    resourceNeeds: [projectTaskOwnerRole],
    costEstimate: { amountMinor: 100_000, currency: 'USD' },
    assumptions: [],
  })).toMatchObject({ ok: true });
  const requests = await workflow.listApprovalRequestsForSubject(approver, { action, subjectId: planId });
  if (!requests.ok || !requests.value[0]) throw new Error('Expected a project plan approval request');
  expect(await workflow.decideApprovalRequest({ ...approver, now: approvalTime }, {
    requestId: requests.value[0].id, decision: 'approved', reason: 'Specialist work and scope approved',
  })).toMatchObject({ ok: true });
  await projectsScenario.applyApprovalDecision(planId, approvalTime);
  expect(await projects.recordProjectTask(projectLead, {
    taskId,
    planId,
    title: 'Complete specialist network verification',
    ownerRole: projectTaskOwnerRole,
    estimatedEffortHours: 12,
    startDate: projectTaskStartDate,
    endDate: projectTaskEndDate,
    milestoneIndex: 0,
  })).toMatchObject({ ok: true });

  const item = `${projectTaskOwnerRole} capacity`;
  projectExternalCapacity.set(projectsScenario, {
    ...actors,
    projectLead,
    planId,
    taskId,
    item,
    purpose: `Project plan ${planId} requires ${item} for network verification`,
    requestedDeliveryDate: projectTaskStartDate,
  });
});

Given('no internal capacity is confirmed', async ({ projectsScenario }) => {
  const state = projectExternalCapacityFor(projectsScenario);
  expect(await state.projects.assignProjectTask(state.projectLead, {
    taskId: state.taskId, memberPrincipalId: state.approver.principal.id,
  })).toMatchObject({ ok: false, error: { code: 'conflict' } });
  expect(await state.projects.getProjectPlanTaskAssignments(state.projectLead, { planId: state.planId }))
    .toMatchObject({ ok: true, value: [] });
});

When('the project lead requests external capacity at {string}', async ({ projectsScenario }, workSite: string) => {
  const state = projectExternalCapacityFor(projectsScenario);
  state.workSite = workSite;
  state.request = await state.procurement.submitBusinessNeedRequest(state.projectLead, {
    item: state.item,
    quantity: 12,
    workSite,
    requestedDeliveryDate: state.requestedDeliveryDate,
    purpose: state.purpose,
    priorCommitmentMadeWithoutApproval: false,
  });
});

Then('the request is routed to the authorized procurement or workforce process', async ({ projectsScenario }) => {
  const state = projectExternalCapacityFor(projectsScenario);
  expect(state.request).toMatchObject({
    ok: true,
    value: {
      requesterPrincipalId: state.lead.principal.id,
      item: state.item,
      quantity: 12,
      workSite: state.workSite,
      requestedDeliveryDate: state.requestedDeliveryDate,
      purpose: state.purpose,
      status: 'pending_review',
    },
  });
  expect(state.projectLead.principal.permissions).toContain('procurement.request.create');
  if (!state.workSite) throw new Error('Expected an explicit work site for the request');
  const unauthorizedLead: ExecutionContext = {
    ...state.projectLead,
    principal: {
      ...state.projectLead.principal,
      permissions: state.projectLead.principal.permissions.filter(permission => permission !== 'procurement.request.create'),
    },
  };
  expect(await state.procurement.submitBusinessNeedRequest(unauthorizedLead, {
    item: state.item,
    quantity: 12,
    workSite: state.workSite,
    requestedDeliveryDate: state.requestedDeliveryDate,
    purpose: state.purpose,
    priorCommitmentMadeWithoutApproval: false,
  })).toMatchObject({ ok: false, error: { code: 'forbidden' } });
});

Then('the project does not represent an unapproved external commitment as assigned work', async ({ projectsScenario }) => {
  const state = projectExternalCapacityFor(projectsScenario);
  expect(state.request).toMatchObject({ ok: true, value: { commitmentStatus: 'none' } });
  expect(await state.projects.getProjectTask(state.projectLead, { taskId: state.taskId })).toMatchObject({
    ok: true, value: { taskId: state.taskId, assignedMemberPrincipalId: null },
  });
  expect(await state.projects.getProjectPlanTaskAssignments(state.projectLead, { planId: state.planId }))
    .toMatchObject({ ok: true, value: [] });
});

Given('a candidate has reviewed the vacancy, including its application privacy information', async ({}) => {
  // Step: Given a candidate has reviewed the vacancy, including its application privacy information
  // From: e2e/features/recruiting/candidate.feature:7:5
  throw new Error("Needs implementation");
});

When('the candidate submits an application with the requested role-related information', async ({}) => {
  // Step: When the candidate submits an application with the requested role-related information
  // From: e2e/features/recruiting/candidate.feature:8:5
  throw new Error("Needs implementation");
});

Then('the candidate receives confirmation of the application, followed by the next stated step', async ({}) => {
  // Step: Then the candidate receives confirmation of the application, followed by the next stated step
  // From: e2e/features/recruiting/candidate.feature:9:5
  throw new Error("Needs implementation");
});

Given('a candidate has submitted an application; the vacancy permits changes before its deadline', async ({}) => {
  // Step: Given a candidate has submitted an application; the vacancy permits changes before its deadline
  // From: e2e/features/recruiting/candidate.feature:14:5
  throw new Error("Needs implementation");
});

When('the candidate updates an application field', async ({}) => {
  // Step: When the candidate updates an application field
  // From: e2e/features/recruiting/candidate.feature:15:5
  throw new Error("Needs implementation");
});

Then('the candidate can see the updated information; the recruiter can review the current version', async ({}) => {
  // Step: Then the candidate can see the updated information; the recruiter can review the current version
  // From: e2e/features/recruiting/candidate.feature:16:5
  throw new Error("Needs implementation");
});


Given('a candidate is completing a selection stage before a conditional offer', async ({}) => {
  // Step: Given a candidate is completing a selection stage before a conditional offer
  // From: e2e/features/recruiting/candidate.feature:28:5
  throw new Error("Needs implementation");
});

When('the employer asks whether the candidate can perform a specific job function', async ({}) => {
  // Step: When the employer asks whether the candidate can perform a specific job function
  // From: e2e/features/recruiting/candidate.feature:29:5
  throw new Error("Needs implementation");
});

Then('the question does not require the candidate to disclose a disability or medical history', async ({}) => {
  // Step: Then the question does not require the candidate to disclose a disability or medical history
  // From: e2e/features/recruiting/candidate.feature:30:5
  throw new Error("Needs implementation");
});

Given('a candidate receives notice that an employment decision may rely on a consumer report', async ({}) => {
  // Step: Given a candidate receives notice that an employment decision may rely on a consumer report
  // From: e2e/features/recruiting/candidate.feature:35:5
  throw new Error("Needs implementation");
});

When('the candidate reviews the report, including its rights summary', async ({}) => {
  // Step: When the candidate reviews the report, including its rights summary
  // From: e2e/features/recruiting/candidate.feature:36:5
  throw new Error("Needs implementation");
});

Then('the candidate has an opportunity to dispute inaccurate or incomplete information before the final decision', async ({}) => {
  // Step: Then the candidate has an opportunity to dispute inaccurate or incomplete information before the final decision
  // From: e2e/features/recruiting/candidate.feature:37:5
  throw new Error("Needs implementation");
});

Given('a candidate has an active application', async ({ recruitingScenario }) => {
  await recruitingScenario.prepareCandidateWithdrawal();
  expect(recruitingScenario.candidateApplication?.ok).toBe(true);
});

When('the candidate withdraws from the vacancy', async ({ recruitingScenario }) => {
  await recruitingScenario.withdrawCandidateApplication();
});

Then('the candidate receives confirmation; the application is no longer presented as active', async ({ recruitingScenario }) => {
  const withdrawal = recruitingScenario.candidateWithdrawal;
  expect(recruitingScenario.candidateWithdrawalError).toBeUndefined();
  expect(withdrawal?.ok).toBe(true);
  if (!withdrawal?.ok) return;
  expect(withdrawal.value).toMatchObject({
    applicationId: recruitingScenario.candidateApplication?.ok
      ? recruitingScenario.candidateApplication.value.id
      : undefined,
    status: 'withdrawn',
  });
  expect(withdrawal.value.withdrawnAt).toBeInstanceOf(Date);
  expect(await recruitingScenario.hasRetainedWithdrawnApplication()).toBe(true);
});

Given('a recruiter has recorded a final decision not to progress the application', async ({}) => {
  // Step: Given a recruiter has recorded a final decision not to progress the application
  // From: e2e/features/recruiting/candidate.feature:49:5
  throw new Error("Needs implementation");
});

When('the candidate is notified of the outcome', async ({}) => {
  // Step: When the candidate is notified of the outcome
  // From: e2e/features/recruiting/candidate.feature:50:5
  throw new Error("Needs implementation");
});

Then('the candidate receives the decision, together with any stated route for questions or feedback', async ({}) => {
  // Step: Then the candidate receives the decision, together with any stated route for questions or feedback
  // From: e2e/features/recruiting/candidate.feature:51:5
  throw new Error("Needs implementation");
});

Given('a candidate opens a vacancy after its stated closing time', async ({ recruitingScenario }) => {
  await recruitingScenario.prepareClosedVacancyApplication();
  expect(recruitingScenario.published).toMatchObject({ ok: true });
});

When('the candidate tries to submit an application', async ({ recruitingScenario }) => {
  await recruitingScenario.submitClosedVacancyApplication();
});

Then('the candidate is told that applications are closed; no submission confirmation is shown', async ({ recruitingScenario }) => {
  const candidateView = await recruitingScenario.getCandidateView();
  expect(candidateView).toMatchObject({ ok: true, value: { closesAt: new Date('2026-01-02T00:00:00.000Z') } });
  expect(recruitingScenario.candidateApplication).toMatchObject({
    ok: false,
    error: { code: 'conflict', details: { reason: 'applications_closed' } },
  });
  expect(await recruitingScenario.hasCandidateApplicationRecord()).toBe(false);
});

Given('a team has a documented skills or capacity gap', async ({}) => {
  // Step: Given a team has a documented skills or capacity gap
  // From: e2e/features/recruiting/hiring-manager.feature:7:5
  throw new Error("Needs implementation");
});

When('a hiring manager requests a role with a documented business need, duties, location', async ({}) => {
  // Step: When a hiring manager requests a role with a documented business need, duties, location
  // From: e2e/features/recruiting/hiring-manager.feature:8:5
  throw new Error("Needs implementation");
});

Then('the hiring manager can see whether the requisition is awaiting review, approved, or declined', async ({}) => {
  // Step: Then the hiring manager can see whether the requisition is awaiting review, approved, or declined
  // From: e2e/features/recruiting/hiring-manager.feature:9:5
  throw new Error("Needs implementation");
});

Given('a recruiter has shared applications for a vacancy with approved selection criteria', async ({ recruitingScenario }) => {
  await recruitingScenario.prepareHiringManagerRecommendation();
});

When('a hiring manager submits a shortlist recommendation', async ({ recruitingScenario }) => {
  await recruitingScenario.recordManagerShortlistRecommendation();
});

Then('the recruiter can see the recommendation with its job-related evidence', async ({ recruitingScenario }) => {
  const recommendation = await recruitingScenario.getManagerShortlistRecommendationAsRecruiter();
  expect(recommendation?.ok).toBe(true);
  if (!recommendation?.ok) return;
  expect(recommendation.value.decision).toBe('shortlisted');
  expect(recommendation.value.reason).toBe('The recorded evidence supports the job-related criteria.');
  expect(recommendation.value.evidence).toEqual([
    { criterion: 'Employee relations experience', evidence: 'Led employee relations case reviews.' },
    { criterion: 'HR operations leadership', evidence: 'Managed HR operations service delivery.' },
  ]);
});


Given('a selected candidate is moving to the hiring process', async ({}) => {
  // Step: Given a selected candidate is moving to the hiring process
  // From: e2e/features/recruiting/hiring-manager.feature:28:5
  throw new Error("Needs implementation");
});

When('a hiring manager receives the approved handoff', async ({}) => {
  // Step: When a hiring manager receives the approved handoff
  // From: e2e/features/recruiting/hiring-manager.feature:29:5
  throw new Error("Needs implementation");
});

Then('the handoff contains only information needed to prepare for hiring; unrelated candidate records are omitted', async ({}) => {
  // Step: Then the handoff contains only information needed to prepare for hiring; unrelated candidate records are omitted
  // From: e2e/features/recruiting/hiring-manager.feature:30:5
  throw new Error("Needs implementation");
});

Given('a recruiter is considering rejecting a candidate based wholly or partly on a consumer report from a consumer reporting agency', async ({}) => {
  // Step: Given a recruiter is considering rejecting a candidate based wholly or partly on a consumer report from a consumer reporting agency
  // From: e2e/features/recruiting/recruiter.feature:44:5
  throw new Error("Needs implementation");
});

Given('the applicable pre-adverse notice and response requirements have been established', async ({}) => {
  // Step: And the applicable pre-adverse notice and response requirements have been established
  // From: e2e/features/recruiting/recruiter.feature:45:5
  throw new Error("Needs implementation");
});

When('the recruiter starts the adverse-action process', async ({}) => {
  // Step: When the recruiter starts the adverse-action process
  // From: e2e/features/recruiting/recruiter.feature:46:5
  throw new Error("Needs implementation");
});

Then('the candidate receives a copy of the report relied on and the prescribed summary of rights', async ({}) => {
  // Step: Then the candidate receives a copy of the report relied on and the prescribed summary of rights
  // From: e2e/features/recruiting/recruiter.feature:47:5
  throw new Error("Needs implementation");
});

Then('the candidate is told how to respond before a final decision', async ({}) => {
  // Step: And the candidate is told how to respond before a final decision
  // From: e2e/features/recruiting/recruiter.feature:48:5
  throw new Error("Needs implementation");
});

Then('the application remains pending while the required response and review steps are incomplete', async ({}) => {
  // Step: And the application remains pending while the required response and review steps are incomplete
  // From: e2e/features/recruiting/recruiter.feature:49:5
  throw new Error("Needs implementation");
});

Given('an authorized decision-maker has recorded a final decision not to select a candidate', async ({}) => {
  // Step: Given an authorized decision-maker has recorded a final decision not to select a candidate
  // From: e2e/features/recruiting/recruiter.feature:63:5
  throw new Error("Needs implementation");
});

Given('the decision includes a job-related reason and supporting evidence', async ({}) => {
  // Step: And the decision includes a job-related reason and supporting evidence
  // From: e2e/features/recruiting/recruiter.feature:64:5
  throw new Error("Needs implementation");
});

Given('all required pre-decision notices, response periods and reviews are complete', async ({}) => {
  // Step: And all required pre-decision notices, response periods and reviews are complete
  // From: e2e/features/recruiting/recruiter.feature:65:5
  throw new Error("Needs implementation");
});

When('a recruiter closes the application', async ({}) => {
  // Step: When a recruiter closes the application
  // From: e2e/features/recruiting/recruiter.feature:66:5
  throw new Error("Needs implementation");
});

Then('the application is recorded as unsuccessful', async ({}) => {
  // Step: Then the application is recorded as unsuccessful
  // From: e2e/features/recruiting/recruiter.feature:67:5
  throw new Error("Needs implementation");
});

Then('authorized hiring staff can see the decision reason, decision-maker and decision date', async ({}) => {
  // Step: And authorized hiring staff can see the decision reason, decision-maker and decision date
  // From: e2e/features/recruiting/recruiter.feature:68:5
  throw new Error("Needs implementation");
});

Then('those staff can see the candidate notice status separately from the decision', async ({}) => {
  // Step: And those staff can see the candidate notice status separately from the decision
  // From: e2e/features/recruiting/recruiter.feature:69:5
  throw new Error("Needs implementation");
});

Then('any outstanding required final notice remains visible as an obligation', async ({}) => {
  // Step: And any outstanding required final notice remains visible as an obligation
  // From: e2e/features/recruiting/recruiter.feature:70:5
  throw new Error("Needs implementation");
});
