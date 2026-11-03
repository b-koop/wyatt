import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { LearningCompletion, PerformanceObjective, RecordOwnLearningCompletionInput, RecordOwnPerformanceObjectiveInput } from '../contracts.js';

export interface LearningCompletionRepository {
  create(
    organizationId: OrganizationId,
    learnerPrincipalId: PrincipalId,
    input: RecordOwnLearningCompletionInput,
    recordedAt: Date,
  ): Promise<LearningCompletion>;
}

export interface PerformanceObjectiveRepository {
  create(
    organizationId: OrganizationId,
    workerPrincipalId: PrincipalId,
    input: RecordOwnPerformanceObjectiveInput,
    recordedAt: Date,
  ): Promise<PerformanceObjective>;
}
