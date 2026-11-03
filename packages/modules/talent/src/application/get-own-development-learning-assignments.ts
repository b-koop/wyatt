import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { LearningAssignment } from '../contracts.js';
import type { LearningAssignmentRepository } from './ports.js';

export async function getOwnDevelopmentLearningAssignments(
  context: ExecutionContext,
  repository: LearningAssignmentRepository,
): Promise<Result<readonly LearningAssignment[]>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('talent.learning.assignment.read.own')) {
    return err({ code: 'forbidden' });
  }

  return ok(await repository.getOwn(context.organizationId, context.principal.id));
}
