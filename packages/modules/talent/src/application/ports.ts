import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { LearningCompletion, RecordOwnLearningCompletionInput } from '../contracts.js';

export interface LearningCompletionRepository {
  create(
    organizationId: OrganizationId,
    learnerPrincipalId: PrincipalId,
    input: RecordOwnLearningCompletionInput,
    recordedAt: Date,
  ): Promise<LearningCompletion>;
}
