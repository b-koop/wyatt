import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type {
  AssignDevelopmentLearningInput,
  CompletePerformanceReviewInput,
  LearningAccessBarrierReport,
  LearningAssignment,
  LearningCompletion,
  PerformanceObjective,
  PerformanceRecordCorrection,
  PerformanceReview,
  PerformanceReviewResponse,
  RecordOwnLearningCompletionInput,
  RecordOwnPerformanceObjectiveInput,
  RecordOwnPerformanceReviewResponseInput,
  RecordPerformanceRecordCorrectionInput,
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

export interface PerformanceRecordCorrectionRepository {
  create(
    organizationId: OrganizationId,
    administratorPrincipalId: PrincipalId,
    input: RecordPerformanceRecordCorrectionInput,
    recordedAt: Date,
  ): Promise<PerformanceRecordCorrection>;
}

export interface PerformanceReviewRepository {
  create(
    organizationId: OrganizationId,
    managerPrincipalId: PrincipalId,
    input: CompletePerformanceReviewInput,
    recordedAt: Date,
  ): Promise<PerformanceReview | undefined>;
}

export interface LearningAssignmentRepository {
  create(
    organizationId: OrganizationId,
    assignedByPrincipalId: PrincipalId,
    input: AssignDevelopmentLearningInput,
    assignedAt: Date,
  ): Promise<LearningAssignment>;
  getOwn(
    organizationId: OrganizationId,
    workerPrincipalId: PrincipalId,
  ): Promise<readonly LearningAssignment[]>;
}
