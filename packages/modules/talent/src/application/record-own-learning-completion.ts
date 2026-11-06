import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { LearningCompletion, RecordOwnLearningCompletionInput } from '../contracts.js';
import type { LearningCompletionRepository } from './ports.js';
import { isCalendarDate, isNonEmptySafeText } from './validation.ts';

export async function recordOwnLearningCompletion(
  context: ExecutionContext,
  value: unknown,
  repository: LearningCompletionRepository,
): Promise<Result<LearningCompletion>> {
  if (!isInput(value)) return err({ code: 'invalid_input' });
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('talent.learning.completion.record.own')) {
    return err({ code: 'forbidden' });
  }

  return ok(await repository.create(context.organizationId, context.principal.id, value, context.now));
}

function isInput(value: unknown): value is RecordOwnLearningCompletionInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return isNonEmptySafeText(record.learningReference) && isCalendarDate(record.completionDate);
}
