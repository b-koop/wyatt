import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type {
  LearningAccessBarrierReport,
  LearningCompletion,
  PerformanceObjective,
  PerformanceReviewResponse,
  RecordOwnLearningCompletionInput,
  RecordOwnPerformanceObjectiveInput,
  RecordOwnPerformanceReviewResponseInput,
  ReportOwnLearningAccessBarrierInput,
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

export interface LearningAccessBarrierReportRepository {
  create(
    organizationId: OrganizationId,
    workerPrincipalId: PrincipalId,
    input: ReportOwnLearningAccessBarrierInput,
    recordedAt: Date,
  ): Promise<LearningAccessBarrierReport>;
}
