import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { LearningAccessBarrierReport, ReportOwnLearningAccessBarrierInput } from '../contracts.js';
import type { LearningAccessBarrierReportRepository } from './ports.js';
import { isNonEmptySafeText } from './validation.ts';

export async function reportOwnLearningAccessBarrier(
  context: ExecutionContext,
  value: unknown,
  repository: LearningAccessBarrierReportRepository,
): Promise<Result<LearningAccessBarrierReport>> {
  if (!isInput(value)) return err({ code: 'invalid_input' });
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('talent.learning.access_barrier.report.own')) {
    return err({ code: 'forbidden' });
  }

  return ok(await repository.create(context.organizationId, context.principal.id, value, context.now));
}

function isInput(value: unknown): value is ReportOwnLearningAccessBarrierInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return isNonEmptySafeText(record.assignmentReference)
    && isNonEmptySafeText(record.accessBarrier);
}
