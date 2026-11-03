import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type {
  LearningCompletion,
  PerformanceObjective,
  PerformanceReviewResponse,
  RecordOwnLearningCompletionInput,
  RecordOwnPerformanceObjectiveInput,
  RecordOwnPerformanceReviewResponseInput,
} from '../contracts.js';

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

export interface PerformanceReviewResponseRepository {
  create(
    organizationId: OrganizationId,
    workerPrincipalId: PrincipalId,
    input: RecordOwnPerformanceReviewResponseInput,
    recordedAt: Date,
  ): Promise<PerformanceReviewResponse>;
}
