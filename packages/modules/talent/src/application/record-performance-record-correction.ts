import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { PerformanceRecordCorrection, RecordPerformanceRecordCorrectionInput } from '../contracts.js';
import type { PerformanceRecordCorrectionRepository } from './ports.js';
import { isNonEmptySafeText } from './validation.ts';

export async function recordPerformanceRecordCorrection(
  context: ExecutionContext,
  value: unknown,
  repository: PerformanceRecordCorrectionRepository,
): Promise<Result<PerformanceRecordCorrection>> {
  if (!isInput(value)) return err({ code: 'invalid_input' });
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('talent.performance.record.correct')) {
    return err({ code: 'forbidden' });
  }

  return ok(await repository.create(context.organizationId, context.principal.id, value, context.now));
}

function isInput(value: unknown): value is RecordPerformanceRecordCorrectionInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return isNonEmptySafeText(record.recordReference)
    && isNonEmptySafeText(record.disputedStatement)
    && isNonEmptySafeText(record.correctedStatement);
}
