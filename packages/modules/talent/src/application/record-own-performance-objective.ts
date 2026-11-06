import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { PerformanceObjective, RecordOwnPerformanceObjectiveInput } from '../contracts.js';
import type { PerformanceObjectiveRepository } from './ports.js';
import { isCalendarDate, isNonEmptySafeText } from './validation.ts';

export async function recordOwnPerformanceObjective(
  context: ExecutionContext,
  value: unknown,
  repository: PerformanceObjectiveRepository,
): Promise<Result<PerformanceObjective>> {
  if (!isInput(value)) return err({ code: 'invalid_input' });
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('talent.objective.record.own')) {
    return err({ code: 'forbidden' });
  }

  return ok(await repository.create(context.organizationId, context.principal.id, value, context.now));
}

function isInput(value: unknown): value is RecordOwnPerformanceObjectiveInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return isNonEmptySafeText(record.objective)
    && isNonEmptySafeText(record.successMeasure)
    && isCalendarDate(record.reviewDate);
}
