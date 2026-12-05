import { err, ok, type ExecutionContext } from '@wyatt/kernel';

export type AggregateActionReviewId = { reportId: string };
type DecisionSource = 'workforce_trend' | 'automated_score';
type DecisionReview = {
  source: DecisionSource;
  scope: string;
  limitations: string;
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
export type StoredAggregateActionReview = AggregateActionReview & { decisionReview: DecisionReview | null };

export type AggregateTrendPresentation = AggregateActionReviewId & {
  use: 'group_decision_support';
  individualAction: AggregateActionReview | null;
  decisionReview?: DecisionReview & {
    safeguards: readonly ('discrimination_review' | 'automated_decision_review')[];
  };
};

export interface AggregateActionReviewRepository {
  submit(context: ExecutionContext, reportId: string, reference: string, decisionReview?: DecisionReview): Promise<boolean>;
  read(context: ExecutionContext, reportId: string, forReview: boolean): Promise<StoredAggregateActionReview | undefined>;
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
  const { source, scope, limitations } = fields(value);
  const reportScope = text(scope);
  const reportLimitations = text(limitations);
  if ((source !== 'workforce_trend' && source !== 'automated_score') || !reportScope || !reportLimitations) return;
  return { source, scope: reportScope, limitations: reportLimitations };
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
  return ok<AggregateTrendPresentation>({
    reportId,
    use: 'group_decision_support',
    individualAction: storedReview ? {
      proposalReference: storedReview.proposalReference,
      humanReviewReference: storedReview.humanReviewReference,
      legalReviewReference: storedReview.legalReviewReference,
    } : null,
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
