import { err, ok, type ExecutionContext } from '@wyatt/kernel';

export type AggregateActionReviewId = { reportId: string };
export type PresentAggregateTrendInput = AggregateActionReviewId & { proposalReference?: string };
export type RecordAggregateActionReviewInput = AggregateActionReviewId & { kind: 'human' | 'legal'; reviewReference: string };
export type AggregateActionReview = {
  proposalReference: string;
  humanReviewReference: string | null;
  legalReviewReference: string | null;
};
export type AggregateTrendPresentation = AggregateActionReviewId & {
  use: 'group_decision_support';
  individualAction: AggregateActionReview | null;
};

export interface AggregateActionReviewRepository {
  submit(context: ExecutionContext, reportId: string, reference: string): Promise<boolean>;
  read(context: ExecutionContext, reportId: string): Promise<AggregateActionReview | undefined>;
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
function can(context: ExecutionContext, permission: string) {
  return context.principal.kind === 'user' && context.principal.permissions.includes(`workforce.aggregate_trend.${permission}`);
}

export async function presentAggregateTrend(context: ExecutionContext, input: unknown, repository: AggregateActionReviewRepository) {
  if (!can(context, 'present')) return err({ code: 'forbidden' });
  const data = fields(input);
  const reportId = readId(data.reportId);
  const reference = text(data.proposalReference);
  if (!reportId || (data.proposalReference !== undefined && !reference)) return err({ code: 'invalid_input' });
  if (reference && !await repository.submit(context, reportId, reference)) return err({ code: 'conflict' });
  const individualAction = await repository.read(context, reportId);
  if (reference && !individualAction) return err({ code: "conflict" });
  return ok<AggregateTrendPresentation>({ reportId, use: 'group_decision_support', individualAction: individualAction ?? null });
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
