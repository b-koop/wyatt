import { getMissedObjectiveDeadline, recordMissedObjectiveDeadline, recordPerformanceFeedback, reviewPerformanceHandoff, type ReportingManagerReader } from './application/performance-handoff.ts';
import { PostgresPerformanceHandoffRepository } from './infrastructure/postgres-performance-handoff-repository.ts';
import { recordCriticalSuccessionRole, recordSuccessionEvidence, reviewSuccessionCoverage } from './application/succession-coverage.ts';
import { PostgresSuccessionCoverageRepository } from './infrastructure/postgres-succession-coverage-repository.ts';
import { getQualificationEvidence, recordQualificationEvidence } from './application/qualification-evidence.ts';
import { PostgresQualificationEvidenceRepository } from './infrastructure/postgres-qualification-evidence-repository.ts';
import type { ExecutionContext } from '@wyatt/kernel';
import { reviewLearningAssignmentStatus } from './application/review-learning-assignment-status.ts';
import { assignDevelopmentLearning } from './application/assign-development-learning.ts';
import { getOwnDevelopmentLearningAssignments } from './application/get-own-development-learning-assignments.ts';
import { PostgresLearningAssignmentRepository } from './infrastructure/postgres-learning-assignment-repository.ts';
import { completePerformanceReview } from './application/complete-performance-review.ts';
import { PostgresPerformanceReviewRepository } from './infrastructure/postgres-performance-review-repository.ts';
import { recordPerformanceRecordCorrection } from './application/record-performance-record-correction.ts';
import { PostgresPerformanceRecordCorrectionRepository } from './infrastructure/postgres-performance-record-correction-repository.ts';
import { reportOwnLearningAccessBarrier } from './application/report-own-learning-access-barrier.ts';
import { PostgresLearningAccessBarrierReportRepository } from './infrastructure/postgres-learning-access-barrier-report-repository.ts';
import { recordOwnPerformanceReviewResponse } from './application/record-own-performance-review-response.ts';
import { PostgresPerformanceReviewResponseRepository } from './infrastructure/postgres-performance-review-response-repository.ts';
import type { DatabaseTransaction } from '@wyatt/db';
import { recordOwnLearningCompletion } from './application/record-own-learning-completion.ts';
import { PostgresLearningCompletionRepository } from './infrastructure/postgres-learning-completion-repository.ts';
import { recordOwnPerformanceObjective } from './application/record-own-performance-objective.ts';
import { PostgresPerformanceObjectiveRepository } from './infrastructure/postgres-performance-objective-repository.ts';

export type {
  AssignDevelopmentLearningInput,
  CompletePerformanceReviewInput,
  CriticalSuccessionRole,
  SuccessionCoverage,
  SuccessionEvidence,
  LearningAccessBarrierReport,
  LearningAssignment,
  QualificationEvidence,
  QualificationEvidenceStatus,
  RecordQualificationEvidenceInput,
  LearningAssignmentStatus,
  ReviewLearningAssignmentStatusInput,
  LearningCompletion,
  PerformanceObjective,
  MissedObjectiveInput,
  MissedObjectiveOutcome,
  RecordMissedObjectiveInput,
  PerformanceHandoff,
  PerformanceHandoffInput,
  RecordPerformanceFeedbackInput,
  PerformanceRecordCorrection,
  PerformanceRecordCorrectionHistoryEntry,
  PerformanceReview,
  PerformanceReviewObjectiveContext,
  PerformanceReviewResponse,
  PerformanceReviewWorkerComment,
  RecordOwnLearningCompletionInput,
  RecordOwnPerformanceObjectiveInput,
  RecordOwnPerformanceReviewResponseInput,
  RecordPerformanceRecordCorrectionInput,
  ReportOwnLearningAccessBarrierInput,
} from './contracts.js';

export function createTalentModule(isCurrentReportingManager?: ReportingManagerReader) {
  return {
    operations: {
      recordMissedObjectiveDeadline: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        recordMissedObjectiveDeadline(
          context, input, new PostgresPerformanceHandoffRepository(uow.transaction as DatabaseTransaction),
          id => isCurrentReportingManager?.(context, id, uow.transaction) ?? Promise.resolve(false),
        ),
      getMissedObjectiveDeadline: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getMissedObjectiveDeadline(
          context, input, new PostgresPerformanceHandoffRepository(uow.transaction as DatabaseTransaction),
          id => isCurrentReportingManager?.(context, id, uow.transaction) ?? Promise.resolve(false),
        ),
      recordPerformanceFeedback: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        recordPerformanceFeedback(
          context, input, new PostgresPerformanceHandoffRepository(uow.transaction as DatabaseTransaction),
          id => isCurrentReportingManager?.(context, id, uow.transaction) ?? Promise.resolve(false),
        ),
      reviewPerformanceHandoff: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        reviewPerformanceHandoff(
          context, input, new PostgresPerformanceHandoffRepository(uow.transaction as DatabaseTransaction),
          id => isCurrentReportingManager?.(context, id, uow.transaction) ?? Promise.resolve(false),
        ),
      recordCriticalSuccessionRole: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        recordCriticalSuccessionRole(context, input, new PostgresSuccessionCoverageRepository(uow.transaction as DatabaseTransaction)),
      recordSuccessionEvidence: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        recordSuccessionEvidence(context, input, new PostgresSuccessionCoverageRepository(uow.transaction as DatabaseTransaction)),
      reviewSuccessionCoverage: async (context: ExecutionContext, _input: unknown, uow: { readonly transaction: unknown }) =>
        reviewSuccessionCoverage(context, new PostgresSuccessionCoverageRepository(uow.transaction as DatabaseTransaction)),
      recordQualificationEvidence: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        recordQualificationEvidence(context, input, new PostgresQualificationEvidenceRepository(uow.transaction as DatabaseTransaction)),
      getQualificationEvidence: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getQualificationEvidence(context, input, new PostgresQualificationEvidenceRepository(uow.transaction as DatabaseTransaction)),
      reviewLearningAssignmentStatus: async (
        context: Parameters<typeof reviewLearningAssignmentStatus>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => reviewLearningAssignmentStatus(
        context,
        input,
        new PostgresLearningAssignmentRepository(uow.transaction as DatabaseTransaction),
      ),
      recordOwnLearningCompletion: async (
        context: Parameters<typeof recordOwnLearningCompletion>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => recordOwnLearningCompletion(
        context,
        input,
        new PostgresLearningCompletionRepository(uow.transaction as DatabaseTransaction),
      ),
      recordOwnPerformanceObjective: async (
        context: Parameters<typeof recordOwnPerformanceObjective>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => recordOwnPerformanceObjective(
        context,
        input,
        new PostgresPerformanceObjectiveRepository(uow.transaction as DatabaseTransaction),
      ),
      recordOwnPerformanceReviewResponse: async (
        context: Parameters<typeof recordOwnPerformanceReviewResponse>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => recordOwnPerformanceReviewResponse(
        context,
        input,
        new PostgresPerformanceReviewResponseRepository(uow.transaction as DatabaseTransaction),
      ),
      reportOwnLearningAccessBarrier: async (
        context: Parameters<typeof reportOwnLearningAccessBarrier>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => reportOwnLearningAccessBarrier(
        context,
        input,
        new PostgresLearningAccessBarrierReportRepository(uow.transaction as DatabaseTransaction),
      ),
      recordPerformanceRecordCorrection: async (
        context: Parameters<typeof recordPerformanceRecordCorrection>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => recordPerformanceRecordCorrection(
        context,
        input,
        new PostgresPerformanceRecordCorrectionRepository(uow.transaction as DatabaseTransaction),
      ),
      completePerformanceReview: async (
        context: Parameters<typeof completePerformanceReview>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => completePerformanceReview(
        context,
        input,
        new PostgresPerformanceReviewRepository(uow.transaction as DatabaseTransaction),
      ),
      assignDevelopmentLearning: async (
        context: Parameters<typeof assignDevelopmentLearning>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => assignDevelopmentLearning(
        context,
        input,
        new PostgresLearningAssignmentRepository(uow.transaction as DatabaseTransaction),
      ),
      getOwnDevelopmentLearningAssignments: async (
        context: Parameters<typeof getOwnDevelopmentLearningAssignments>[0],
        _input: unknown,
        uow: { readonly transaction: unknown },
      ) => getOwnDevelopmentLearningAssignments(
        context,
        new PostgresLearningAssignmentRepository(uow.transaction as DatabaseTransaction),
      ),
    },
  } as const;
}
