import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { LearningCompletion, RecordOwnLearningCompletionInput } from '../contracts.js';
import type { LearningCompletionRepository } from './ports.js';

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
  return typeof record.learningReference === 'string'
    && record.learningReference.trim().length > 0
    && !/[\u0000-\u001f\u007f]/.test(record.learningReference)
    && typeof record.completionDate === 'string'
    && isCalendarDate(record.completionDate);
}

function isCalendarDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year === 0 || month < 1 || month > 12 || day < 1) return false;
  const daysInMonth = month === 2
    ? year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28
    : month === 4 || month === 6 || month === 9 || month === 11 ? 30 : 31;
  return day <= daysInMonth;
}
