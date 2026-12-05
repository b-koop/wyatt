import { err, ok, type ExecutionContext } from '@wyatt/kernel';

export const PROJECT_RISK_DISPOSITION_ACTION = 'projects.risk.disposition';
export const PROJECT_SCOPE_CHANGE_REVIEW_ACTION = 'projects.scope_change.review';
export const PROJECT_PLAN_APPROVAL_ACTION = 'projects.plan.approve';
export const APPLY_PROJECT_PLAN_WORKFLOW_DECISION = 'projects.plan.workflow.apply';

type PlanProposal = {
  outcome: string;
  deliverables: string[];
  ownerPrincipalId: string;
  milestones: { name: string; targetDate: string }[];
  resourceNeeds: string[];
  costEstimate: { amountMinor: number; currency: string };
  assumptions: string[];
};

export type SubmitProjectPlanInput = PlanProposal & { planId: string };
export type ProjectPlanDecisionInput = { planId: string; outcome: 'approved' | 'rejected'; reasons: readonly string[] };
export type ProjectPlan = SubmitProjectPlanInput & {
  submittedAt: Date;
  status: 'pending_approval' | ProjectPlanDecisionInput['outcome'];
  decision: { reasons: readonly string[]; recordedAt: Date } | null;
};

type ScopeChangeImpacts = {
  schedule: string;
  capacity: string;
  cost: string;
  risk: string;
  acceptance: string;
};

export type ProposeScopeChangeInput = {
  changeId: string;
  planId: string;
  deliverable: string;
  impacts: ScopeChangeImpacts;
};

export type ProjectScopeChange = ProposeScopeChangeInput & { submittedAt: Date };

export type RecordProjectRiskInput = {
  planId: string;
  riskId: string;
  risk: string;
  impact: string;
  ownerPrincipalId: string;
  requestedDecision: string;
  exposure: number;
  tolerance: number;
  leadAuthority: number;
};

export type ProjectRiskRecord = RecordProjectRiskInput & { recordedAt: Date; escalatedAt: Date | null };

export type ProjectRiskReview = ProjectRiskRecord & (
  | { status: 'open'; disposition: null }
  | { status: 'disposed'; disposition: { outcome: 'approved' | 'rejected'; reasons: readonly string[] } }
);

export interface ProjectPlansRepository {
  recordRisk(context: ExecutionContext, input: RecordProjectRiskInput): Promise<boolean>;
  readRisk(context: ExecutionContext, riskId: string): Promise<ProjectRiskRecord | undefined>;
  markRiskEscalated(context: ExecutionContext, riskId: string): Promise<boolean>;
  submit(context: ExecutionContext, input: SubmitProjectPlanInput): Promise<'created' | 'retry' | 'conflict'>;
  proposeChange(context: ExecutionContext, input: ProposeScopeChangeInput): Promise<'created' | 'retry' | 'conflict'>;
  readChange(context: ExecutionContext, changeId: string): Promise<ProjectScopeChange | undefined>;
  read(context: ExecutionContext, planId: string): Promise<ProjectPlan | undefined>;
  applyDecision(context: ExecutionContext, input: ProjectPlanDecisionInput): Promise<boolean>;
}

type ApprovalInput = { action: string; subjectId: string };
export type ProjectPlanApproval = {
  approvalGate?: (input: ApprovalInput) => Promise<unknown>;
  workflowApprovalRequest?: (input: ApprovalInput) => Promise<void>;
};

function fields(input: unknown): Record<string, unknown> {
  return input && typeof input === 'object' ? input as Record<string, unknown> : {};
}

function readId(value: unknown) {
  return typeof value === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value) ? value.toLowerCase() : undefined;
}

function readText(value: unknown) {
  return typeof value === 'string' && value.length <= 4000 && !value.includes('\0') ? value.trim() : undefined;
}

function readTextList(value: unknown) {
  if (!Array.isArray(value)) return undefined;
  const result = value.map(readText);
  return result.every((item): item is string => !!item) ? result : undefined;
}

function readMilestone(value: unknown) {
  const data = fields(value);
  const name = readText(data.name);
  const { targetDate } = data;
  if (!name || typeof targetDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(targetDate)
    || targetDate.startsWith('0000')) return undefined;
  const date = new Date(`${targetDate}T00:00:00Z`);
  if (Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === targetDate) return { name, targetDate };
}

function readProposal(data: Record<string, unknown>): PlanProposal | undefined {
  const outcome = readText(data.outcome);
  const ownerPrincipalId = readText(data.ownerPrincipalId);
  const deliverables = readTextList(data.deliverables);
  const resourceNeeds = readTextList(data.resourceNeeds);
  const assumptions = readTextList(data.assumptions);
  const milestones = Array.isArray(data.milestones) ? data.milestones.map(readMilestone) : [];
  const { amountMinor, currency } = fields(data.costEstimate);
  if (!outcome || !ownerPrincipalId || !deliverables?.length || !resourceNeeds || !assumptions || !milestones.length
    || !milestones.every((milestone): milestone is NonNullable<typeof milestone> => !!milestone)
    || typeof amountMinor !== 'number' || !Number.isSafeInteger(amountMinor) || amountMinor < 0
    || typeof currency !== 'string' || !/^[A-Z]{3}$/.test(currency)) return undefined;
  return { outcome, ownerPrincipalId, deliverables, resourceNeeds, assumptions, milestones, costEstimate: { amountMinor, currency } };
}

export async function submitProjectPlan(context: ExecutionContext, input: unknown, repository: ProjectPlansRepository, workflow: ProjectPlanApproval) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('projects.plan.submit')) return err({ code: 'forbidden' });
  const data = fields(input);
  const planId = readId(data.planId);
  const proposal = readProposal(data);
  if (!planId || !proposal) return err({ code: 'invalid_input' });

  const approval = { action: PROJECT_PLAN_APPROVAL_ACTION, subjectId: planId };
  const gate = fields(await workflow.approvalGate?.(approval));
  if (gate.configured !== true || !workflow.workflowApprovalRequest) {
    return err({ code: 'conflict', details: { reason: 'approval_policy_missing' } });
  }
  const result = await repository.submit(context, { planId, ...proposal });
  if (result === 'conflict') return err({ code: 'conflict' });
  if (result === 'created') await workflow.workflowApprovalRequest(approval);
  return ok(true as const);
}

export async function getProjectPlanForReview(context: ExecutionContext, input: unknown, repository: ProjectPlansRepository) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('projects.plan.review')) return err({ code: 'forbidden' });
  const planId = readId(fields(input).planId);
  if (!planId) return err({ code: 'invalid_input' });

  const plan = await repository.read(context, planId);
  return plan ? ok(plan) : err({ code: 'not_found' });
}

export async function applyProjectPlanDecision(context: ExecutionContext, input: unknown, repository: ProjectPlansRepository) {
  if (context.principal.kind !== 'client' || !context.principal.permissions.includes(APPLY_PROJECT_PLAN_WORKFLOW_DECISION)) {
    return err({ code: 'forbidden' });
  }
  const data = fields(input);
  const planId = readId(data.planId);
  const reasons = readTextList(data.reasons);
  const { outcome } = data;
  if (!planId || !reasons?.length || (outcome !== 'approved' && outcome !== 'rejected')) return err({ code: 'invalid_input' });

  return await repository.applyDecision(context, { planId, outcome, reasons }) ? ok(true as const) : err({ code: 'conflict' });
}

export async function proposeScopeChange(context: ExecutionContext, input: unknown, repository: ProjectPlansRepository, workflow: ProjectPlanApproval) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('projects.plan.submit')) return err({ code: 'forbidden' });
  const data = fields(input);
  const planId = readId(data.planId);
  const changeId = readId(data.changeId);
  const deliverable = readText(data.deliverable);
  const impact = fields(data.impacts);
  const schedule = readText(impact.schedule);
  const capacity = readText(impact.capacity);
  const cost = readText(impact.cost);
  const risk = readText(impact.risk);
  const acceptance = readText(impact.acceptance);
  if (!planId || !changeId || !deliverable || !schedule || !capacity || !cost || !risk || !acceptance) return err({ code: 'invalid_input' });

  const baseline = await repository.read(context, planId);
  if (!baseline) return err({ code: 'not_found' });
  if (baseline.ownerPrincipalId !== context.principal.id) return err({ code: 'forbidden' });
  if (baseline.status !== 'approved' || baseline.deliverables.includes(deliverable)) return err({ code: 'conflict' });

  const review = { action: PROJECT_SCOPE_CHANGE_REVIEW_ACTION, subjectId: changeId };
  const gate = fields(await workflow.approvalGate?.(review));
  if (gate.configured !== true || !workflow.workflowApprovalRequest) {
    return err({ code: 'conflict', details: { reason: 'approval_policy_missing' } });
  }
  const result = await repository.proposeChange(context, {
    changeId, planId, deliverable, impacts: { schedule, capacity, cost, risk, acceptance },
  });
  if (result === 'conflict') return err({ code: 'conflict' });
  if (result === 'created') await workflow.workflowApprovalRequest(review);
  return ok(true as const);
}

export async function getScopeChangeForReview(context: ExecutionContext, input: unknown, repository: ProjectPlansRepository) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('projects.plan.review')) return err({ code: 'forbidden' });
  const changeId = readId(fields(input).changeId);
  if (!changeId) return err({ code: 'invalid_input' });

  const change = await repository.readChange(context, changeId);
  return change ? ok(change) : err({ code: 'not_found' });
}

function readRiskScore(value: unknown) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : undefined;
}

export async function recordProjectRisk(context: ExecutionContext, input: unknown, repository: ProjectPlansRepository) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('projects.plan.submit')) return err({ code: 'forbidden' });
  const data = fields(input);
  const planId = readId(data.planId);
  const riskId = readId(data.riskId);
  const risk = readText(data.risk);
  const impact = readText(data.impact);
  const ownerPrincipalId = readText(data.ownerPrincipalId);
  const requestedDecision = readText(data.requestedDecision);
  const exposure = readRiskScore(data.exposure);
  const tolerance = readRiskScore(data.tolerance);
  const leadAuthority = readRiskScore(data.leadAuthority);
  if (!planId || !riskId || !risk || !impact || !ownerPrincipalId || !requestedDecision
    || exposure === undefined || tolerance === undefined || leadAuthority === undefined) {
    return err({ code: 'invalid_input' });
  }

  const plan = await repository.read(context, planId);
  if (!plan) return err({ code: 'not_found' });
  if (plan.ownerPrincipalId !== context.principal.id) return err({ code: 'forbidden' });
  const recorded = await repository.recordRisk(context, {
    planId, riskId, risk, impact, ownerPrincipalId, requestedDecision, exposure, tolerance, leadAuthority,
  });
  return recorded ? ok(true as const) : err({ code: 'conflict' });
}

export async function escalateProjectRisk(context: ExecutionContext, input: unknown, repository: ProjectPlansRepository, workflow: ProjectPlanApproval) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('projects.plan.submit')) return err({ code: 'forbidden' });
  const riskId = readId(fields(input).riskId);
  if (!riskId) return err({ code: 'invalid_input' });
  const risk = await repository.readRisk(context, riskId);
  if (!risk) return err({ code: 'not_found' });
  const plan = await repository.read(context, risk.planId);
  if (plan?.ownerPrincipalId !== context.principal.id) return err({ code: 'forbidden' });
  if (risk.exposure <= risk.tolerance && risk.exposure <= risk.leadAuthority) return err({ code: 'conflict' });
  if (risk.escalatedAt) return risk.escalatedAt <= context.now ? ok(true as const) : err({ code: 'conflict' });

  const review = { action: PROJECT_RISK_DISPOSITION_ACTION, subjectId: riskId };
  const gate = fields(await workflow.approvalGate?.(review));
  if (gate.configured !== true || !workflow.workflowApprovalRequest) {
    return err({ code: 'conflict', details: { reason: 'approval_policy_missing' } });
  }
  if (await repository.markRiskEscalated(context, riskId)) await workflow.workflowApprovalRequest(review);
  return ok(true as const);
}

export async function getProjectRiskForReview(context: ExecutionContext, input: unknown, repository: ProjectPlansRepository, workflow: ProjectPlanApproval) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('projects.plan.review')) return err({ code: 'forbidden' });
  const riskId = readId(fields(input).riskId);
  if (!riskId) return err({ code: 'invalid_input' });
  const risk = await repository.readRisk(context, riskId);
  if (!risk?.escalatedAt || risk.escalatedAt > context.now) return err({ code: 'not_found' });
  const gate = fields(await workflow.approvalGate?.({ action: PROJECT_RISK_DISPOSITION_ACTION, subjectId: riskId }));
  const outcome = gate.status;
  const reasons = readTextList(gate.reasons);
  const review: ProjectRiskReview = (outcome === 'approved' || outcome === 'rejected') && reasons
    ? { ...risk, status: 'disposed', disposition: { outcome, reasons } }
    : { ...risk, status: 'open', disposition: null };
  return ok(review);
}
