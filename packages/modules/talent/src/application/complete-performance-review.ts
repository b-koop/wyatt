import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { CompletePerformanceReviewInput, PerformanceReview } from '../contracts.js';
import type { PerformanceReviewRepository } from './ports.js';
import { isCalendarDate, isNonEmptySafeText } from './validation.ts';

export async function completePerformanceReview(
  context: ExecutionContext,
  value: unknown,
  repository: PerformanceReviewRepository,
): Promise<Result<PerformanceReview>> {
  if (!isInput(value)) return err({ code: 'invalid_input' });
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('talent.performance.review.complete')) {
    return err({ code: 'forbidden' });
  }

  const review = await repository.create(context.organizationId, context.principal.id, value, context.now);
  return review ? ok(review) : err({ code: 'not_found' });
}

function isInput(value: unknown): value is CompletePerformanceReviewInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return isNonEmptySafeText(record.workerPrincipalId)
    && isNonEmptySafeText(record.objectiveReference)
    && isNonEmptySafeText(record.reviewReference)
    && isCalendarDate(record.feedbackDate)
    && isNonEmptySafeText(record.evidence)
    && isNonEmptySafeText(record.outcome)
    && isNonEmptySafeText(record.agreedNextSteps);
}
