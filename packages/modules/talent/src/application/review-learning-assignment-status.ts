import { err, ok, type ExecutionContext, type OrganizationId, type Result } from '@wyatt/kernel';
import type { LearningAssignmentStatus } from '../contracts.js';
import { isNonEmptySafeText } from './validation.ts';

export async function reviewLearningAssignmentStatus(
  context: ExecutionContext,
  input: unknown,
  repository: {
    reviewStatus(organizationId: OrganizationId, learningReference: string): Promise<readonly LearningAssignmentStatus[]>;
  },
): Promise<Result<readonly LearningAssignmentStatus[]>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('talent.learning.assignment.review')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object' || !('learningReference' in input) || !isNonEmptySafeText(input.learningReference)) {
    return err({ code: 'invalid_input' });
  }
  return ok(await repository.reviewStatus(context.organizationId, input.learningReference.trim()));
}
