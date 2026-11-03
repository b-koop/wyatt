import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { AssignDevelopmentLearningInput, LearningAssignment } from '../contracts.js';
import type { LearningAssignmentRepository } from './ports.js';
import { isCalendarDate, isNonEmptySafeText } from './validation.ts';

export async function assignDevelopmentLearning(
  context: ExecutionContext,
  value: unknown,
  repository: LearningAssignmentRepository,
): Promise<Result<LearningAssignment>> {
  if (!isInput(value)) return err({ code: 'invalid_input' });
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('talent.learning.assignment.create')) {
    return err({ code: 'forbidden' });
  }

  return ok(await repository.create(context.organizationId, context.principal.id, value, context.now));
}

function isInput(value: unknown): value is AssignDevelopmentLearningInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return isNonEmptySafeText(record.workerPrincipalId)
    && isNonEmptySafeText(record.learningReference)
    && isNonEmptySafeText(record.purpose)
    && isCalendarDate(record.dueDate);
}
