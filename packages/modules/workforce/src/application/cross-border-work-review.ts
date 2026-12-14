import { err, ok, type ExecutionContext } from '@wyatt/kernel';

export const localReviewQuestions = {
  payroll: 'What local payroll and reporting obligations apply?',
  tax: 'What local tax obligations apply to the worker and entity?',
  social_security: 'What social-security coverage and contributions apply?',
  immigration: 'What work authorization or immigration requirements apply?',
  employment: 'What employment and worker-classification requirements apply?',
} as const;

export type LocalWorkReviewTopic = keyof typeof localReviewQuestions;
export type DesignateLocalWorkReviewOwnerInput = { country: string; topic: LocalWorkReviewTopic; reviewerPrincipalId: string };
export type CrossBorderWorkProposalInput = {
  workerReference: string;
  engagementModel: 'employee' | 'contractor' | null;
  entityReference: string | null;
  originCountry: string;
  destinationCountry: string;
  workLocation: string;
  workPattern?: string;
  startsOn: string;
  endsOn: string;
};
export type LocalWorkReviewTask = DesignateLocalWorkReviewOwnerInput & { question: string; response?: string };
export type CrossBorderWorkReview = {
  facts: CrossBorderWorkProposalInput;
  status: 'pending_local_review' | 'blocked_pending_classification' | 'approved' | 'needs_reassessment';
  approvalReference?: string;
  supersedesId?: string;
  reassessmentId?: string;
  blockers?: readonly ('legal_entity_unconfirmed' | 'engagement_model_unconfirmed')[];
  tasks: readonly LocalWorkReviewTask[];
};

export type LocalWorkReviewQuestion = Pick<LocalWorkReviewTask, 'country' | 'topic' | 'question'>;

function readiness(facts: CrossBorderWorkProposalInput) {
  const blockers: NonNullable<CrossBorderWorkReview['blockers']>[number][] = [];
  if (!facts.entityReference) blockers.push('legal_entity_unconfirmed');
  if (!facts.engagementModel) blockers.push('engagement_model_unconfirmed');
  return blockers.length
    ? { status: 'blocked_pending_classification' as const, blockers }
    : { status: 'pending_local_review' as const };
}

function reviewQuestions(facts: CrossBorderWorkProposalInput, formerDestination = facts.destinationCountry): LocalWorkReviewQuestion[] {
  if (readiness(facts).status === 'blocked_pending_classification') {
    return [{
      country: facts.destinationCountry,
      topic: 'employment',
      question: 'Confirm the legal employing or contracting entity and assess the engagement model under the applicable local worker-classification tests.',
    }];
  }
  const topics = Object.keys(localReviewQuestions) as LocalWorkReviewTopic[];
  return [...new Set([facts.originCountry, facts.destinationCountry, formerDestination])].flatMap(country =>
    topics.map(topic => ({ country, topic, question: localReviewQuestions[topic] })));
}

export type RecordCrossBorderWorkApprovalInput = { proposalId: string; approvalReference: string };
export type ReassessCrossBorderWorkInput = { proposalId: string; destinationCountry: string; workLocation: string; workPattern?: string };

type RecordedCrossBorderReview = Pick<CrossBorderWorkReview, 'facts' | 'tasks' | 'approvalReference' | 'supersedesId' | 'reassessmentId'>;

type LocalReviewHandoffKey = { proposalId: string; country: string; topic: LocalWorkReviewTopic };

export type UpdateLocalWorkReviewHandoffInput = LocalReviewHandoffKey & (
  | { action: 'schedule'; responseDueAt: Date }
  | { action: 'respond'; response: string }
  | { action: 'reassign'; reviewerPrincipalId: string; responseDueAt: Date }
);
export type OverdueLocalWorkReview = LocalReviewHandoffKey & { reviewerPrincipalId: string; responseDueAt: Date };

export type RecordWorkerMobilityArrangementInput = {
  workerPrincipalId: string;
  engagementModel: 'employee' | 'contractor';
  entityReference: string;
  originCountry: string;
  intakeOwnerPrincipalId: string;
};
export type SubmitWorkerMobilityRequestInput = {
  destinationCountry: string;
  workLocation: string;
  startsOn: string;
  endsOn: string;
  workPattern: string;
};
export type CorrectWorkerMobilityRequestInput = Omit<SubmitWorkerMobilityRequestInput, 'workPattern'> & { proposalId: string };
export type WorkerMobilityRequest = {
  reportedPlans: SubmitWorkerMobilityRequestInput;
  status: CrossBorderWorkReview['status'];
  replacementProposalId?: string;
  guidance: string;
};
type RecordedWorkerMobilityArrangement = Omit<RecordWorkerMobilityArrangementInput, 'workerPrincipalId'> & { workerReference: string };

export type WorkerMobilityFollowup = {
  readonly proposalId: string;
  readonly intakeOwnerPrincipalId: string;
  readonly requestedAt: Date;
};

export interface CrossBorderWorkReviewRepository {
  designate(context: ExecutionContext, input: DesignateLocalWorkReviewOwnerInput): Promise<boolean>;
  record(context: ExecutionContext, input: CrossBorderWorkProposalInput, questions: readonly LocalWorkReviewQuestion[], supersedesId?: string, workerRequest?: { intakeOwnerPrincipalId: string }): Promise<string | undefined>;
  recordWorkerArrangement(context: ExecutionContext, input: RecordWorkerMobilityArrangementInput): Promise<boolean>;
  findOwnWorkerArrangement(context: ExecutionContext): Promise<RecordedWorkerMobilityArrangement | undefined>;
  findOwnMobilityRequest(context: ExecutionContext, proposalId: string): Promise<Pick<RecordedCrossBorderReview, 'facts' | 'approvalReference' | 'reassessmentId'> | undefined>;
  requestWorkerFollowup(context: ExecutionContext, proposalId: string): Promise<WorkerMobilityFollowup | undefined>;
  listWorkerFollowups(context: ExecutionContext): Promise<readonly WorkerMobilityFollowup[]>;
  updateHandoff(context: ExecutionContext, input: UpdateLocalWorkReviewHandoffInput): Promise<boolean>;
  listOverdueHandoffs(context: ExecutionContext): Promise<readonly OverdueLocalWorkReview[]>;
  recordApproval(context: ExecutionContext, input: RecordCrossBorderWorkApprovalInput): Promise<boolean>;
  find(context: ExecutionContext, proposalId: string, intakeAccess: boolean): Promise<RecordedCrossBorderReview | undefined>;
}

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const countries = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' });

function isCountry(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Z]{2}$/.test(value) && value !== 'ZZ' && countries.of(value) !== undefined;
}
function isDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = new Date(value);
  return Number.isFinite(time.getTime()) && time.toISOString().slice(0, 10) === value;
}
function readText(value: unknown): string | undefined {
  return typeof value === 'string' && value.length <= 200 && !value.includes('\0') ? value.trim() || undefined : undefined;
}
function hasPermission(context: ExecutionContext, permission: string): boolean {
  return context.principal.kind === 'user' && context.principal.permissions.includes('workforce.cross_border_work.' + permission);
}

export async function designateLocalWorkReviewOwner(context: ExecutionContext, input: unknown, repository: CrossBorderWorkReviewRepository) {
  if (!hasPermission(context, 'designate')) return err({ code: 'forbidden' });
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { country, topic, reviewerPrincipalId } = input as Record<string, unknown>;
  if (!isCountry(country) || typeof topic !== 'string' || !Object.hasOwn(localReviewQuestions, topic) ||
    typeof reviewerPrincipalId !== 'string' || !uuid.test(reviewerPrincipalId)) return err({ code: 'invalid_input' });
  return await repository.designate(context, { country, topic: topic as LocalWorkReviewTopic, reviewerPrincipalId: reviewerPrincipalId.toLowerCase() })
    ? ok(true as const) : err({ code: 'conflict' });
}

export async function recordCrossBorderWorkProposal(context: ExecutionContext, input: unknown, repository: CrossBorderWorkReviewRepository) {
  if (!hasPermission(context, 'intake')) return err({ code: 'forbidden' });
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const data = input as Record<string, unknown>;
  const workerReference = readText(data.workerReference);
  const entityReference = data.entityReference === null ? null : readText(data.entityReference);
  const workLocation = readText(data.workLocation);
  const workPattern = readText(data.workPattern);
  const { engagementModel, originCountry, destinationCountry, startsOn, endsOn } = data;
  if (!workerReference || entityReference === undefined || !workLocation || (data.workPattern !== undefined && !workPattern) ||
    (engagementModel !== 'employee' && engagementModel !== 'contractor' && engagementModel !== null) ||
    !isCountry(originCountry) || !isCountry(destinationCountry) || originCountry === destinationCountry ||
    !isDate(startsOn) || !isDate(endsOn) || endsOn < startsOn) return err({ code: 'invalid_input' });
  const facts: CrossBorderWorkProposalInput = { workerReference, engagementModel, entityReference, originCountry, destinationCountry, workLocation, startsOn, endsOn, workPattern };
  const id = await repository.record(context, facts, reviewQuestions(facts));
  return id ? ok(id) : err({ code: 'conflict' });
}

export async function getCrossBorderWorkReview(context: ExecutionContext, input: unknown, repository: CrossBorderWorkReviewRepository) {
  const intakeAccess = hasPermission(context, 'intake');
  if (!intakeAccess && !hasPermission(context, 'review')) return err({ code: 'forbidden' });
  const id = input && typeof input === 'object' && 'proposalId' in input ? input.proposalId : undefined;
  if (typeof id !== 'string' || !uuid.test(id)) return err({ code: 'invalid_input' });
  const review = await repository.find(context, id, intakeAccess);
  if (!review) return err({ code: 'not_found' });
  if (review.reassessmentId) return ok({ ...review, status: 'needs_reassessment' as const });
  if (review.approvalReference) return ok({ ...review, status: 'approved' as const });
  return ok({ ...review, ...readiness(review.facts) });
}

export async function recordCrossBorderWorkApproval(context: ExecutionContext, input: unknown, repository: CrossBorderWorkReviewRepository) {
  if (!hasPermission(context, 'approval.record')) return err({ code: 'forbidden' });
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { proposalId, approvalReference: reference } = input as Record<string, unknown>;
  const approvalReference = readText(reference);
  if (typeof proposalId !== 'string' || !uuid.test(proposalId) || !approvalReference) return err({ code: 'invalid_input' });
  return await repository.recordApproval(context, { proposalId, approvalReference }) ? ok(true as const) : err({ code: 'conflict' });
}

export async function reassessCrossBorderWork(context: ExecutionContext, input: unknown, repository: CrossBorderWorkReviewRepository) {
  if (!hasPermission(context, 'intake')) return err({ code: 'forbidden' });
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { proposalId, destinationCountry, workLocation: rawLocation, workPattern: rawPattern } = input as Record<string, unknown>;
  const workLocation = readText(rawLocation);
  const workPattern = readText(rawPattern);
  if (typeof proposalId !== 'string' || !uuid.test(proposalId) || !isCountry(destinationCountry) ||
    !workLocation || (rawPattern !== undefined && !workPattern)) return err({ code: 'invalid_input' });
  const previous = await repository.find(context, proposalId, true);
  if (!previous?.approvalReference || previous.reassessmentId ||
    previous.facts.startsOn <= context.now.toISOString().slice(0, 10)) return err({ code: 'conflict' });
  const facts = {
    ...previous.facts, destinationCountry, workLocation, workPattern: workPattern ?? previous.facts.workPattern,
  };
  if (facts.originCountry === destinationCountry || (destinationCountry === previous.facts.destinationCountry &&
    workLocation === previous.facts.workLocation && facts.workPattern === previous.facts.workPattern)) return err({ code: 'invalid_input' });
  const id = await repository.record(context, facts, reviewQuestions(facts, previous.facts.destinationCountry), proposalId);
  return id ? ok(id) : err({ code: 'conflict' });
}

export async function updateLocalWorkReviewHandoff(context: ExecutionContext, input: unknown, repository: CrossBorderWorkReviewRepository) {
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { proposalId, country, topic, action, response: rawResponse, responseDueAt, reviewerPrincipalId } = input as Record<string, unknown>;
  if (!hasPermission(context, action === 'respond' ? 'review' : 'intake')) return err({ code: 'forbidden' });
  if (typeof proposalId !== 'string' || !uuid.test(proposalId) || !isCountry(country) ||
    typeof topic !== 'string' || !Object.hasOwn(localReviewQuestions, topic)) return err({ code: 'invalid_input' });
  const key = { proposalId, country, topic: topic as LocalWorkReviewTopic };
  let update: UpdateLocalWorkReviewHandoffInput;
  if (action === 'respond') {
    const response = readText(rawResponse);
    if (!response) return err({ code: 'invalid_input' });
    update = { ...key, action, response };
  } else {
    if (!(responseDueAt instanceof Date) || !Number.isFinite(responseDueAt.getTime()) || responseDueAt <= context.now) {
      return err({ code: 'invalid_input' });
    }
    if (action === 'schedule') {
      update = { ...key, action, responseDueAt };
    } else if (action === 'reassign' && typeof reviewerPrincipalId === 'string' && uuid.test(reviewerPrincipalId)) {
      update = { ...key, action, reviewerPrincipalId: reviewerPrincipalId.toLowerCase(), responseDueAt };
    } else {
      return err({ code: 'invalid_input' });
    }
  }
  return await repository.updateHandoff(context, update) ? ok(true as const) : err({ code: 'conflict' });
}

export async function listOverdueLocalWorkReviews(context: ExecutionContext, repository: CrossBorderWorkReviewRepository) {
  if (!hasPermission(context, 'intake')) return err({ code: 'forbidden' });
  return ok(await repository.listOverdueHandoffs(context));
}

export async function recordWorkerMobilityArrangement(context: ExecutionContext, input: unknown, repository: CrossBorderWorkReviewRepository) {
  if (!hasPermission(context, 'intake')) return err({ code: 'forbidden' });
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { workerPrincipalId, engagementModel, entityReference: entity, originCountry, intakeOwnerPrincipalId } = input as Record<string, unknown>;
  const entityReference = readText(entity);
  if (typeof workerPrincipalId !== 'string' || !uuid.test(workerPrincipalId) ||
    typeof intakeOwnerPrincipalId !== 'string' || !uuid.test(intakeOwnerPrincipalId) ||
    (engagementModel !== 'employee' && engagementModel !== 'contractor') || !entityReference || !isCountry(originCountry)) {
    return err({ code: 'invalid_input' });
  }
  const recorded = await repository.recordWorkerArrangement(context, {
    workerPrincipalId: workerPrincipalId.toLowerCase(), engagementModel, entityReference, originCountry,
    intakeOwnerPrincipalId: intakeOwnerPrincipalId.toLowerCase(),
  });
  return recorded ? ok(true as const) : err({ code: 'conflict' });
}

export async function submitWorkerMobilityRequest(context: ExecutionContext, input: unknown, repository: CrossBorderWorkReviewRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { destinationCountry, workLocation: location, startsOn, endsOn, workPattern: pattern } = input as Record<string, unknown>;
  const workLocation = readText(location);
  const workPattern = readText(pattern);
  if (!isCountry(destinationCountry) || !workLocation || !workPattern || !isDate(startsOn) || !isDate(endsOn) || endsOn < startsOn ||
    startsOn < context.now.toISOString().slice(0, 10)) return err({ code: 'invalid_input' });
  const arrangement = await repository.findOwnWorkerArrangement(context);
  if (!arrangement) return err({ code: 'not_found' });
  if (arrangement.originCountry === destinationCountry) return err({ code: 'invalid_input' });
  const { intakeOwnerPrincipalId, ...currentFacts } = arrangement;
  const facts = { ...currentFacts, destinationCountry, workLocation, startsOn, endsOn, workPattern };
  const id = await repository.record(context, facts, reviewQuestions(facts), undefined, { intakeOwnerPrincipalId });
  return id ? ok(id) : err({ code: 'conflict' });
}

export async function getOwnWorkerMobilityRequest(context: ExecutionContext, input: unknown, repository: CrossBorderWorkReviewRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const id = input && typeof input === 'object' && 'proposalId' in input ? input.proposalId : undefined;
  if (typeof id !== 'string' || !uuid.test(id)) return err({ code: 'invalid_input' });
  const request = await repository.findOwnMobilityRequest(context, id);
  if (!request || !request.facts.workPattern) return err({ code: 'not_found' });
  const { destinationCountry, workLocation, startsOn, endsOn, workPattern } = request.facts;
  const reportedPlans = { destinationCountry, workLocation, startsOn, endsOn, workPattern };
  const status = request.reassessmentId ? 'needs_reassessment' : request.approvalReference ? 'approved' : 'pending_local_review';
  return ok({
    reportedPlans, status, ...(request.reassessmentId ? { replacementProposalId: request.reassessmentId } : {}),
    guidance: status === 'approved' ? 'Refer to your organization’s approval and its conditions before working from this location.'
      : 'Wait for organizational and qualified local review. This request does not grant permission to work from this location.',
  } satisfies WorkerMobilityRequest);
}

export async function correctWorkerMobilityRequest(context: ExecutionContext, input: unknown, repository: CrossBorderWorkReviewRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { proposalId, destinationCountry, workLocation: location, startsOn, endsOn } = input as Record<string, unknown>;
  const workLocation = readText(location);
  if (typeof proposalId !== 'string' || !uuid.test(proposalId) || !isCountry(destinationCountry) || !workLocation ||
    !isDate(startsOn) || !isDate(endsOn) || endsOn < startsOn || startsOn < context.now.toISOString().slice(0, 10)) {
    return err({ code: 'invalid_input' });
  }
  const previous = await repository.findOwnMobilityRequest(context, proposalId);
  if (!previous) return err({ code: 'not_found' });
  if (previous.approvalReference || previous.reassessmentId) return err({ code: 'conflict' });
  const before = previous.facts;
  if (destinationCountry === before.originCountry || (destinationCountry === before.destinationCountry &&
    workLocation === before.workLocation && startsOn === before.startsOn && endsOn === before.endsOn)) {
    return err({ code: 'invalid_input' });
  }
  const arrangement = await repository.findOwnWorkerArrangement(context);
  if (!arrangement) return err({ code: 'not_found' });
  const facts = { ...before, destinationCountry, workLocation, startsOn, endsOn };
  const id = await repository.record(context, facts, reviewQuestions(facts, before.destinationCountry), proposalId,
    { intakeOwnerPrincipalId: arrangement.intakeOwnerPrincipalId });
  return id ? ok(id) : err({ code: 'conflict' });
}

export async function requestWorkerMobilityFollowup(context: ExecutionContext, input: unknown, repository: CrossBorderWorkReviewRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const id = input && typeof input === 'object' && 'proposalId' in input ? input.proposalId : undefined;
  if (typeof id !== 'string' || !uuid.test(id)) return err({ code: 'invalid_input' });
  const followup = await repository.requestWorkerFollowup(context, id);
  return followup ? ok(followup) : err({ code: 'not_found' });
}

export async function listWorkerMobilityFollowups(context: ExecutionContext, repository: CrossBorderWorkReviewRepository) {
  if (!hasPermission(context, 'intake')) return err({ code: 'forbidden' });
  return ok(await repository.listWorkerFollowups(context));
}
