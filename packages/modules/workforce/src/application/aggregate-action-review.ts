import { err, ok, type ExecutionContext } from '@wyatt/kernel';

export type AggregateActionReviewId = { reportId: string };
type DecisionSource = 'workforce_trend' | 'automated_score';
type DecisionReview = {
  source: DecisionSource;
  scope: string;
  limitations: string;
  solelyAutomatedSignificantEffects?: true;
};

export type PresentAggregateTrendInput = AggregateActionReviewId & {
  proposalReference?: string;
  decisionReview?: DecisionReview;
  forReview?: true;
};
export type RecordAggregateActionReviewInput = AggregateActionReviewId & { kind: 'human' | 'legal'; reviewReference: string };
export type AggregateActionReview = {
  proposalReference: string;
  humanReviewReference: string | null;
  legalReviewReference: string | null;
};
export type SolelyAutomatedAssessmentInput = AggregateActionReviewId & {
  jurisdiction: string;
  legalAssessmentReference: string;
  restriction: 'prohibited' | 'conditional' | 'none_identified' | 'unresolved';
  safeguards?: { humanReview: string; opportunityToExpressView: string; contestRoute: string };
};
export type SolelyAutomatedAssessment = Omit<SolelyAutomatedAssessmentInput, 'reportId'> & {
  assessedBy: string;
  assessedAt: string;
};

export type StoredAggregateActionReview = AggregateActionReview & {
  decisionReview: DecisionReview | null;
  automatedAssessment: SolelyAutomatedAssessment | null;
};

export type AggregateTrendPresentation = AggregateActionReviewId & {
  use: 'group_decision_support';
  individualAction: AggregateActionReview | null;
  solelyAutomatedReview?: {
    status: 'assessment_required' | 'use_blocked' | 'assessment_documented' | 'safeguards_documented';
    assessment: SolelyAutomatedAssessment | null;
  };
  decisionReview?: DecisionReview & {
    safeguards: readonly ('discrimination_review' | 'automated_decision_review')[];
  };
};

export interface AggregateActionReviewRepository {
  submit(context: ExecutionContext, reportId: string, reference: string, decisionReview?: DecisionReview): Promise<boolean>;
  read(context: ExecutionContext, reportId: string, forReview: boolean): Promise<StoredAggregateActionReview | undefined>;
  recordAutomatedAssessment(context: ExecutionContext, reportId: string, assessment: SolelyAutomatedAssessment): Promise<boolean>;
  record(context: ExecutionContext, input: RecordAggregateActionReviewInput): Promise<boolean>;
}

function fields(value: unknown) {
  return value && typeof value === 'object' ? value as Record<string, unknown> : {};
}
function readId(value: unknown) {
  return typeof value === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value) ? value : undefined;
}
function text(value: unknown) {
  return typeof value === 'string' && value.length <= 200 && !value.includes('\0') ? value.trim() || undefined : undefined;
}
function readDecisionReview(value: unknown): DecisionReview | undefined {
  const { source, scope, limitations, solelyAutomatedSignificantEffects } = fields(value);
  const reportScope = text(scope);
  const reportLimitations = text(limitations);
  if ((source !== 'workforce_trend' && source !== 'automated_score') || !reportScope || !reportLimitations) return;
  if (solelyAutomatedSignificantEffects !== undefined
    && (source !== 'automated_score' || solelyAutomatedSignificantEffects !== true)) return;
  return {
    source, scope: reportScope, limitations: reportLimitations,
    ...(solelyAutomatedSignificantEffects && { solelyAutomatedSignificantEffects }),
  };
}
function can(context: ExecutionContext, permission: string) {
  return context.principal.kind === 'user' && context.principal.permissions.includes(`workforce.aggregate_trend.${permission}`);
}

export async function presentAggregateTrend(context: ExecutionContext, input: unknown, repository: AggregateActionReviewRepository) {
  const data = fields(input);
  const forReview = data.forReview === true;
  if (forReview
    ? !can(context, 'review.human') && !can(context, 'review.legal')
    : !can(context, 'present')) return err({ code: 'forbidden' });
  const reportId = readId(data.reportId);
  const reference = text(data.proposalReference);
  const decisionReview = readDecisionReview(data.decisionReview);
  if (!reportId || (data.proposalReference !== undefined && !reference)
    || (data.forReview !== undefined && (!forReview || reference))
    || (data.decisionReview !== undefined && (!decisionReview || !reference))) {
    return err({ code: 'invalid_input' });
  }
  if (reference && !await repository.submit(context, reportId, reference, decisionReview)) return err({ code: 'conflict' });
  const storedReview = await repository.read(context, reportId, forReview);
  if (reference && !storedReview) return err({ code: 'conflict' });
  const recordedContext = storedReview?.decisionReview;
  const assessment = storedReview?.automatedAssessment ?? null;
  return ok<AggregateTrendPresentation>({
    reportId,
    use: 'group_decision_support',
    individualAction: storedReview ? {
      proposalReference: storedReview.proposalReference,
      humanReviewReference: storedReview.humanReviewReference,
      legalReviewReference: storedReview.legalReviewReference,
    } : null,
    ...(recordedContext?.solelyAutomatedSignificantEffects && { solelyAutomatedReview: {
      status: !assessment ? 'assessment_required'
        : assessment.restriction === 'prohibited' || assessment.restriction === 'unresolved'
          ? 'use_blocked' : assessment.safeguards ? 'safeguards_documented' : 'assessment_documented',
      assessment,
    } }),
    ...(recordedContext && { decisionReview: {
      ...recordedContext,
      safeguards: recordedContext.source === 'automated_score'
        ? ['discrimination_review', 'automated_decision_review']
        : ['discrimination_review'],
    } }),
  });
}

export async function recordAggregateActionReview(context: ExecutionContext, input: unknown, repository: AggregateActionReviewRepository) {
  const data = fields(input);
  const { kind } = data;
  if (kind !== 'human' && kind !== 'legal') return err({ code: 'invalid_input' });
  if (!can(context, `review.${kind}`)) return err({ code: 'forbidden' });
  const reportId = readId(data.reportId);
  const reviewReference = text(data.reviewReference);
  if (!reportId || !reviewReference) return err({ code: 'invalid_input' });
  return await repository.record(context, { reportId, kind, reviewReference }) ? ok(true as const) : err({ code: 'conflict' });
}


export async function recordSolelyAutomatedDecisionAssessment(
  context: ExecutionContext, input: unknown, repository: AggregateActionReviewRepository,
) {
  if (!can(context, 'review.legal')) return err({ code: 'forbidden' });
  const data = fields(input);
  const reportId = readId(data.reportId);
  const jurisdiction = text(data.jurisdiction);
  const legalAssessmentReference = text(data.legalAssessmentReference);
  const restriction = data.restriction;
  if (!reportId || !jurisdiction || !legalAssessmentReference
    || (restriction !== 'prohibited' && restriction !== 'conditional'
      && restriction !== 'none_identified' && restriction !== 'unresolved')) {
    return err({ code: 'invalid_input' });
  }
  const routes = fields(data.safeguards);
  const humanReview = text(routes.humanReview);
  const opportunityToExpressView = text(routes.opportunityToExpressView);
  const contestRoute = text(routes.contestRoute);
  const safeguards = humanReview && opportunityToExpressView && contestRoute
    ? { humanReview, opportunityToExpressView, contestRoute } : undefined;
  if (!safeguards && (data.safeguards !== undefined || restriction === 'conditional')) {
    return err({ code: 'invalid_input' });
  }

  const assessment: SolelyAutomatedAssessment = {
    jurisdiction, legalAssessmentReference, restriction,
    ...(safeguards && { safeguards }),
    assessedBy: context.principal.id,
    assessedAt: context.now.toISOString(),
  };
  return await repository.recordAutomatedAssessment(context, reportId, assessment)
    ? ok(true as const) : err({ code: 'conflict' });
}
