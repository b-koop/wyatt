import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import { isDateOnly } from '../domain/employee-profile-status.ts';

export type AnalyticsRetentionRule = {
  datasetId: string;
  purpose: string;
  policyReference: string;
  ownerPrincipalId: string;
  retentionEndsOn: string;
};

export type AnalyticsRetentionDecisionInput = { datasetId: string; reviewOn: string; legalBasis: string; safeguards: string } & (
  | { outcome: 'refer_for_deletion' }
  | { outcome: 'retain_exception'; exceptionReason: string; nextReviewOn: string }
);

export type AnalyticsRetentionDecision = AnalyticsRetentionDecisionInput & { reviewedBy: string; reviewedAt: Date };
export type AnalyticsRetentionReview = AnalyticsRetentionRule & {
  status: 'not_due' | 'review_required' | 'referred_for_deletion';
  reviewOn: string;
  lastDecision: AnalyticsRetentionDecision | null;
};

export interface AnalyticsRetentionRepository {
  register(context: ExecutionContext, rule: AnalyticsRetentionRule): Promise<boolean>;
  findOwnedRule(context: ExecutionContext, datasetId: string): Promise<AnalyticsRetentionRule | undefined>;
  latestDecision(context: ExecutionContext, datasetId: string): Promise<AnalyticsRetentionDecision | null>;
  record(context: ExecutionContext, decision: AnalyticsRetentionDecisionInput): Promise<boolean>;
}

const reviewPermission = 'workforce.analytics_retention.review';
function can(context: ExecutionContext, permission: string) {
  return context.principal.kind === 'user' && context.principal.permissions.includes(permission);
}
function fields(input: unknown): Record<string, unknown> {
  return input && typeof input === 'object' ? input as Record<string, unknown> : {};
}
function uuid(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
}
function date(value: unknown): value is string {
  return typeof value === 'string' && !value.startsWith('0000') && isDateOnly(value);
}
function text(value: unknown, max = 1000) {
  return typeof value === 'string' && value.length <= max && !value.includes('\0') ? value.trim() || undefined : undefined;
}
function currentReview(context: ExecutionContext, rule: AnalyticsRetentionRule, lastDecision: AnalyticsRetentionDecision | null): AnalyticsRetentionReview {
  const reviewOn = lastDecision?.outcome === 'retain_exception'
    ? lastDecision.nextReviewOn
    : lastDecision?.reviewOn ?? rule.retentionEndsOn;
  const today = context.now.toISOString().slice(0, 10);
  return {
    ...rule,
    reviewOn,
    status: lastDecision?.outcome === 'refer_for_deletion' ? 'referred_for_deletion'
      : reviewOn <= today ? 'review_required' : 'not_due',
    lastDecision,
  };
}

export async function registerAnalyticsRetention(context: ExecutionContext, input: unknown, repository: AnalyticsRetentionRepository) {
  if (!can(context, 'workforce.analytics_retention.register')) return err({ code: 'forbidden' });
  const data = fields(input);
  const { datasetId, retentionEndsOn } = data;
  const purpose = text(data.purpose);
  const policyReference = text(data.policyReference);
  const ownerPrincipalId = text(data.ownerPrincipalId, 200);
  if (!uuid(datasetId) || !date(retentionEndsOn) || !purpose || !policyReference || !ownerPrincipalId) {
    return err({ code: 'invalid_input' });
  }
  return await repository.register(context, { datasetId, retentionEndsOn, purpose, policyReference, ownerPrincipalId })
    ? ok(true as const) : err({ code: 'conflict' });
}

export async function getAnalyticsRetentionReview(
  context: ExecutionContext, input: unknown, repository: AnalyticsRetentionRepository,
): Promise<Result<AnalyticsRetentionReview>> {
  if (!can(context, reviewPermission)) return err({ code: 'forbidden' });
  const { datasetId } = fields(input);
  if (!uuid(datasetId)) return err({ code: 'invalid_input' });
  const rule = await repository.findOwnedRule(context, datasetId);
  if (!rule) return err({ code: 'not_found' });
  return ok(currentReview(context, rule, await repository.latestDecision(context, datasetId)));
}

export async function recordAnalyticsRetentionDecision(
  context: ExecutionContext, input: unknown, repository: AnalyticsRetentionRepository,
): Promise<Result<AnalyticsRetentionReview>> {
  if (!can(context, reviewPermission)) return err({ code: 'forbidden' });
  const data = fields(input);
  const { datasetId, reviewOn, outcome, nextReviewOn } = data;
  const legalBasis = text(data.legalBasis);
  const safeguards = text(data.safeguards);
  if (!uuid(datasetId) || !date(reviewOn) || !legalBasis || !safeguards) return err({ code: 'invalid_input' });
  const common = { datasetId, reviewOn, legalBasis, safeguards };
  const exceptionReason = text(data.exceptionReason);
  const today = context.now.toISOString().slice(0, 10);
  let decision: AnalyticsRetentionDecisionInput;
  if (outcome === 'retain_exception' && exceptionReason && date(nextReviewOn) && nextReviewOn > today) {
    decision = { ...common, outcome, exceptionReason, nextReviewOn };
  } else if (outcome === 'refer_for_deletion' && data.exceptionReason === undefined && nextReviewOn === undefined) {
    decision = { ...common, outcome };
  } else {
    return err({ code: 'invalid_input' });
  }

  const rule = await repository.findOwnedRule(context, datasetId);
  if (!rule) return err({ code: 'not_found' });
  const current = currentReview(context, rule, await repository.latestDecision(context, datasetId));
  if (current.status !== 'review_required' || current.reviewOn !== reviewOn) return err({ code: 'conflict' });
  if (!await repository.record(context, decision)) return err({ code: 'conflict' });
  return ok(currentReview(context, rule, { ...decision, reviewedBy: context.principal.id, reviewedAt: context.now }));
}
