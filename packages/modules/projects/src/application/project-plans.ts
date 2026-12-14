import { err, ok, type ExecutionContext } from '@wyatt/kernel';
import { fields, readCalendarDate, readId, readNonNegativeInteger, readText, readTextList } from './input.ts';

export const PROJECT_BUDGET_EXCEPTION_ACTION = 'projects.budget_exception.approve';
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

export type RequestBudgetExceptionInput = {
  planId: string;
  exceptionId: string;
  forecastAmountMinor: number;
  proposedAmountMinor: number;
  effectiveDate: string;
};

type BudgetTerms = { baselineAmountMinor: number; currency: string };

export type BudgetExceptionRecord = RequestBudgetExceptionInput & BudgetTerms & { requestedAt: Date };

export type BudgetExceptionReview = BudgetExceptionRecord & {
  decision: 'pending' | 'approved' | 'rejected';
  rationale: readonly string[];
  approvedAmountMinor: number | null;
  effectiveFundingAmountMinor: number | null;
};

export type ProjectMilestoneInput = { planId: string; milestoneIndex: number };

export type RecordMilestoneProgressInput = ProjectMilestoneInput & {
  ownerPrincipalId: string;
  forecastDate: string;
  completed: boolean;
};

type MilestoneProgress = Omit<RecordMilestoneProgressInput, keyof ProjectMilestoneInput> & { recordedAt: Date };

export type ProjectMilestoneReview = ProjectMilestoneInput & {
  name: string;
  targetDate: string;
  ownerPrincipalId: string;
  forecastDate: string | null;
  status: 'incomplete' | 'late' | 'completed';
  progressRecordedAt: Date | null;
};

export type AcceptProjectDeliverableInput = { planId: string; deliverableIndex: number; evidence: string };

export type ProjectDeliverableAcceptanceReference = { planId: string; deliverableIndex: number };
export type RecordIncompleteProjectDeliverableAcceptanceInput = ProjectDeliverableAcceptanceReference & {
  unmetCriterion: string;
};
export type ProjectDeliverableAcceptanceReview = RecordIncompleteProjectDeliverableAcceptanceInput & {
  decision: 'incomplete';
  actorPrincipalId: string;
  decidedAt: Date;
};

type CloseoutDisposition = { item: string; ownerPrincipalId: string; disposition: string };

export type CloseProjectInput = {
  planId: string;
  outcome: string;
  finalCostAmountMinor: number;
  unresolvedRisks: CloseoutDisposition[];
  handoffs: CloseoutDisposition[];
};

export type CloseoutRecord = CloseProjectInput & { currency: string; closedAt: Date };

export type ProjectCloseoutReview =
  | { status: 'open'; missingDeliverableIndexes: number[]; record: null }
  | { status: 'complete'; missingDeliverableIndexes: []; record: CloseoutRecord };

export interface ProjectPlansRepository {
  acceptDeliverable(context: ExecutionContext, input: AcceptProjectDeliverableInput): Promise<boolean>;
  listAcceptedDeliverables(context: ExecutionContext, planId: string): Promise<readonly number[]>;
  recordIncompleteAcceptance(context: ExecutionContext, input: RecordIncompleteProjectDeliverableAcceptanceInput): Promise<boolean>;
  readAcceptanceReview(context: ExecutionContext, input: ProjectDeliverableAcceptanceReference): Promise<ProjectDeliverableAcceptanceReview | undefined>;
  closeProject(context: ExecutionContext, input: CloseProjectInput & { currency: string }): Promise<boolean>;
  readCloseout(context: ExecutionContext, planId: string): Promise<CloseoutRecord | undefined>;
  recordMilestoneProgress(context: ExecutionContext, input: RecordMilestoneProgressInput): Promise<boolean>;
  readMilestoneProgress(context: ExecutionContext, input: ProjectMilestoneInput): Promise<MilestoneProgress | undefined>;
  requestBudgetException(context: ExecutionContext, input: RequestBudgetExceptionInput & BudgetTerms): Promise<'created' | 'retry' | 'conflict'>;
  readBudgetException(context: ExecutionContext, exceptionId: string): Promise<BudgetExceptionRecord | undefined>;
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
  approvalGate?: (input: ApprovalInput & { readonly asOf?: Date }) => Promise<unknown>;
  workflowApprovalRequest?: (input: ApprovalInput) => Promise<void>;
};

function readMilestone(value: unknown) {
  const data = fields(value);
  const name = readText(data.name);
  const targetDate = readCalendarDate(data.targetDate);
  if (name && targetDate) return { name, targetDate };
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

export async function recordProjectRisk(context: ExecutionContext, input: unknown, repository: ProjectPlansRepository) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('projects.plan.submit')) return err({ code: 'forbidden' });
  const data = fields(input);
  const planId = readId(data.planId);
  const riskId = readId(data.riskId);
  const risk = readText(data.risk);
  const impact = readText(data.impact);
  const ownerPrincipalId = readText(data.ownerPrincipalId);
  const requestedDecision = readText(data.requestedDecision);
  const exposure = readNonNegativeInteger(data.exposure);
  const tolerance = readNonNegativeInteger(data.tolerance);
  const leadAuthority = readNonNegativeInteger(data.leadAuthority);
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

export async function requestBudgetException(context: ExecutionContext, input: unknown, repository: ProjectPlansRepository, workflow: ProjectPlanApproval) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('projects.plan.submit')) return err({ code: 'forbidden' });
  const data = fields(input);
  const planId = readId(data.planId);
  const exceptionId = readId(data.exceptionId);
  const forecastAmountMinor = readNonNegativeInteger(data.forecastAmountMinor);
  const proposedAmountMinor = readNonNegativeInteger(data.proposedAmountMinor);
  const effectiveDate = readCalendarDate(data.effectiveDate);
  if (!planId || !exceptionId || forecastAmountMinor === undefined || proposedAmountMinor === undefined || !effectiveDate) {
    return err({ code: 'invalid_input' });
  }

  const plan = await repository.read(context, planId);
  if (!plan) return err({ code: 'not_found' });
  if (plan.ownerPrincipalId !== context.principal.id) return err({ code: 'forbidden' });
  const { amountMinor: baselineAmountMinor, currency } = plan.costEstimate;
  if (plan.status !== 'approved' || forecastAmountMinor <= baselineAmountMinor || proposedAmountMinor <= baselineAmountMinor) {
    return err({ code: 'conflict' });
  }

  const approval = { action: PROJECT_BUDGET_EXCEPTION_ACTION, subjectId: exceptionId };
  const gate = fields(await workflow.approvalGate?.(approval));
  if (gate.configured !== true || !workflow.workflowApprovalRequest) {
    return err({ code: 'conflict', details: { reason: 'approval_policy_missing' } });
  }
  const result = await repository.requestBudgetException(context, {
    planId, exceptionId, forecastAmountMinor, proposedAmountMinor, effectiveDate, baselineAmountMinor, currency,
  });
  if (result === 'conflict') return err({ code: 'conflict' });
  if (result === 'created') await workflow.workflowApprovalRequest(approval);
  return ok(true as const);
}

export async function getBudgetException(context: ExecutionContext, input: unknown, repository: ProjectPlansRepository, workflow: ProjectPlanApproval) {
  const { principal } = context;
  const canReview = principal.permissions.includes('projects.plan.review');
  if (principal.kind !== 'user' || (!canReview && !principal.permissions.includes('projects.plan.submit'))) return err({ code: 'forbidden' });
  const exceptionId = readId(fields(input).exceptionId);
  if (!exceptionId) return err({ code: 'invalid_input' });
  const exception = await repository.readBudgetException(context, exceptionId);
  if (!exception) return err({ code: 'not_found' });
  if (!canReview && (await repository.read(context, exception.planId))?.ownerPrincipalId !== principal.id) return err({ code: 'forbidden' });

  const gate = fields(await workflow.approvalGate?.({ action: PROJECT_BUDGET_EXCEPTION_ACTION, subjectId: exceptionId, asOf: context.now }));
  const decision = gate.status === 'approved' || gate.status === 'rejected' ? gate.status : 'pending';
  const approvedAmountMinor = decision === 'approved' ? exception.proposedAmountMinor : null;
  const review: BudgetExceptionReview = {
    ...exception,
    decision,
    rationale: decision === 'pending' ? [] : readTextList(gate.reasons) ?? [],
    approvedAmountMinor,
    effectiveFundingAmountMinor: exception.effectiveDate <= context.now.toISOString().slice(0, 10) ? approvedAmountMinor : null,
  };
  return ok(review);
}

function readMilestoneReference(data: Record<string, unknown>): ProjectMilestoneInput | undefined {
  const planId = readId(data.planId);
  const milestoneIndex = readNonNegativeInteger(data.milestoneIndex);
  return planId && milestoneIndex !== undefined ? { planId, milestoneIndex } : undefined;
}

export async function recordMilestoneProgress(context: ExecutionContext, input: unknown, repository: ProjectPlansRepository) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('projects.plan.submit')) return err({ code: 'forbidden' });
  const data = fields(input);
  const reference = readMilestoneReference(data);
  const ownerPrincipalId = readId(data.ownerPrincipalId);
  const forecastDate = readCalendarDate(data.forecastDate);
  const { completed } = data;
  if (!reference || !ownerPrincipalId || !forecastDate || typeof completed !== 'boolean') return err({ code: 'invalid_input' });

  const plan = await repository.read(context, reference.planId);
  if (!plan) return err({ code: 'not_found' });
  if (plan.ownerPrincipalId !== context.principal.id) return err({ code: 'forbidden' });
  if (plan.status !== 'approved') return err({ code: 'conflict' });
  if (!plan.milestones[reference.milestoneIndex]) return err({ code: 'not_found' });
  const recorded = await repository.recordMilestoneProgress(context, { ...reference, ownerPrincipalId, forecastDate, completed });
  return recorded ? ok(true as const) : err({ code: 'conflict' });
}

export async function getMilestoneReview(context: ExecutionContext, input: unknown, repository: ProjectPlansRepository) {
  const { principal } = context;
  const canReview = principal.permissions.includes('projects.plan.review');
  if (principal.kind !== 'user' || (!canReview && !principal.permissions.includes('projects.plan.submit'))) return err({ code: 'forbidden' });
  const reference = readMilestoneReference(fields(input));
  if (!reference) return err({ code: 'invalid_input' });

  const plan = await repository.read(context, reference.planId);
  if (!plan) return err({ code: 'not_found' });
  if (!canReview && plan.ownerPrincipalId !== principal.id) return err({ code: 'forbidden' });
  const milestone = plan.milestones[reference.milestoneIndex];
  if (plan.status !== 'approved' || !milestone) return err({ code: 'not_found' });

  const progress = await repository.readMilestoneProgress(context, reference);
  const isPastTarget = milestone.targetDate < context.now.toISOString().slice(0, 10);
  const review: ProjectMilestoneReview = {
    ...reference,
    ...milestone,
    ownerPrincipalId: progress?.ownerPrincipalId ?? plan.ownerPrincipalId,
    forecastDate: progress?.forecastDate ?? null,
    status: progress?.completed ? 'completed' : isPastTarget ? 'late' : 'incomplete',
    progressRecordedAt: progress?.recordedAt ?? null,
  };
  return ok(review);
}

function readCloseoutDispositions(value: unknown): CloseoutDisposition[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const entries = value.map((entry) => {
    const data = fields(entry);
    const item = readText(data.item);
    const ownerPrincipalId = readId(data.ownerPrincipalId);
    const disposition = readText(data.disposition);
    return item && ownerPrincipalId && disposition ? { item, ownerPrincipalId, disposition } : undefined;
  });
  return entries.every((entry): entry is CloseoutDisposition => entry !== undefined) ? entries : undefined;
}

async function missingDeliverables(context: ExecutionContext, plan: ProjectPlan, repository: ProjectPlansRepository) {
  const accepted = new Set(await repository.listAcceptedDeliverables(context, plan.planId));
  return plan.deliverables.map((_, index) => index).filter((index) => !accepted.has(index));
}

function readDeliverableAcceptanceReference(
  data: ReturnType<typeof fields>,
): ProjectDeliverableAcceptanceReference | undefined {
  const planId = readId(data.planId);
  const deliverableIndex = readNonNegativeInteger(data.deliverableIndex);
  return planId && deliverableIndex !== undefined ? { planId, deliverableIndex } : undefined;
}

export async function acceptProjectDeliverable(context: ExecutionContext, input: unknown, repository: ProjectPlansRepository) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('projects.deliverable.accept')) return err({ code: 'forbidden' });
  const data = fields(input);
  const reference = readDeliverableAcceptanceReference(data);
  const evidence = readText(data.evidence);
  if (!reference || !evidence) return err({ code: 'invalid_input' });

  const plan = await repository.read(context, reference.planId);
  if (plan?.status !== 'approved' || !plan.deliverables[reference.deliverableIndex]) return err({ code: 'not_found' });

  const accepted = await repository.acceptDeliverable(context, { ...reference, evidence });
  return accepted ? ok(true as const) : err({ code: 'conflict' });
}

export async function recordIncompleteProjectDeliverableAcceptance(
  context: ExecutionContext, input: unknown, repository: ProjectPlansRepository,
) {
  if (context.principal.kind !== 'user'
    || !context.principal.permissions.includes('projects.deliverable.accept')) {
    return err({ code: 'forbidden' });
  }
  const data = fields(input);
  const reference = readDeliverableAcceptanceReference(data);
  const unmetCriterion = readText(data.unmetCriterion);
  if (!reference || !unmetCriterion) return err({ code: 'invalid_input' });

  const plan = await repository.read(context, reference.planId);
  if (plan?.status !== 'approved' || !plan.deliverables[reference.deliverableIndex]) return err({ code: 'not_found' });
  const recorded = await repository.recordIncompleteAcceptance(context, { ...reference, unmetCriterion });
  return recorded ? ok(true as const) : err({ code: 'conflict' });
}

export async function getProjectDeliverableAcceptanceReview(
  context: ExecutionContext, input: unknown, repository: ProjectPlansRepository,
) {
  const { principal } = context;
  const canReview = principal.permissions.includes('projects.plan.review');
  if (principal.kind !== 'user'
    || (!canReview && !principal.permissions.includes('projects.plan.submit'))) return err({ code: 'forbidden' });
  const data = fields(input);
  const reference = readDeliverableAcceptanceReference(data);
  if (!reference) return err({ code: 'invalid_input' });

  const plan = await repository.read(context, reference.planId);
  if (!plan) return err({ code: 'not_found' });
  if (!canReview && plan.ownerPrincipalId !== principal.id) return err({ code: 'forbidden' });
  if (plan.status !== 'approved' || !plan.deliverables[reference.deliverableIndex]) return err({ code: 'not_found' });
  const review = await repository.readAcceptanceReview(context, reference);
  return review ? ok(review) : err({ code: 'not_found' });
}

export async function closeProject(context: ExecutionContext, input: unknown, repository: ProjectPlansRepository) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('projects.plan.submit')) return err({ code: 'forbidden' });
  const data = fields(input);
  const planId = readId(data.planId);
  const outcome = readText(data.outcome);
  const finalCostAmountMinor = readNonNegativeInteger(data.finalCostAmountMinor);
  const unresolvedRisks = readCloseoutDispositions(data.unresolvedRisks);
  const handoffs = readCloseoutDispositions(data.handoffs);
  if (!planId || !outcome || finalCostAmountMinor === undefined || !unresolvedRisks || !handoffs) return err({ code: 'invalid_input' });

  const plan = await repository.read(context, planId);
  if (!plan) return err({ code: 'not_found' });
  if (plan.ownerPrincipalId !== context.principal.id) return err({ code: 'forbidden' });
  if (plan.status !== 'approved') return err({ code: 'conflict' });
  const missingDeliverableIndexes = await missingDeliverables(context, plan, repository);
  if (missingDeliverableIndexes.length) return err({ code: 'conflict', details: { missingDeliverableIndexes } });

  const closed = await repository.closeProject(context, {
    planId, outcome, finalCostAmountMinor, currency: plan.costEstimate.currency, unresolvedRisks, handoffs,
  });
  return closed ? ok(true as const) : err({ code: 'conflict' });
}

export async function getProjectCloseout(context: ExecutionContext, input: unknown, repository: ProjectPlansRepository) {
  const { principal } = context;
  const canReview = principal.permissions.includes('projects.plan.review');
  if (principal.kind !== 'user' || (!canReview && !principal.permissions.includes('projects.plan.submit'))) return err({ code: 'forbidden' });
  const planId = readId(fields(input).planId);
  if (!planId) return err({ code: 'invalid_input' });

  const plan = await repository.read(context, planId);
  if (!plan) return err({ code: 'not_found' });
  if (!canReview && plan.ownerPrincipalId !== principal.id) return err({ code: 'forbidden' });
  const record = await repository.readCloseout(context, planId);
  const review: ProjectCloseoutReview = record
    ? { status: 'complete', missingDeliverableIndexes: [], record }
    : { status: 'open', missingDeliverableIndexes: await missingDeliverables(context, plan, repository), record: null };
  return ok(review);
}
