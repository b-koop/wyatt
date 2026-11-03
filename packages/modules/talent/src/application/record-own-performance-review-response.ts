import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { PerformanceReviewResponse, RecordOwnPerformanceReviewResponseInput } from '../contracts.js';
import type { PerformanceReviewResponseRepository } from './ports.js';
import { isNonEmptySafeText } from './validation.ts';

export async function recordOwnPerformanceReviewResponse(
  context: ExecutionContext,
  value: unknown,
  repository: PerformanceReviewResponseRepository,
): Promise<Result<PerformanceReviewResponse>> {
  if (!isInput(value)) return err({ code: 'invalid_input' });
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('talent.review.response.record.own')) {
    return err({ code: 'forbidden' });
  }

  return ok(await repository.create(context.organizationId, context.principal.id, value, context.now));
}

function isInput(value: unknown): value is RecordOwnPerformanceReviewResponseInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return isNonEmptySafeText(record.reviewReference)
    && isNonEmptySafeText(record.disputedStatement)
    && isNonEmptySafeText(record.response);
}
