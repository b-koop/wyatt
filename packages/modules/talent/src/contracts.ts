import type { OrganizationId, PrincipalId } from '@wyatt/kernel';

export interface RecordOwnLearningCompletionInput {
  readonly learningReference: string;
  readonly completionDate: string;
}

export interface LearningCompletion {
  readonly id: string;
  readonly organizationId: OrganizationId;
  readonly learnerPrincipalId: PrincipalId;
  readonly learningReference: string;
  readonly status: 'completed';
  readonly completionDate: string;
  readonly recordedAt: Date;
}

export interface RecordOwnPerformanceObjectiveInput {
  readonly objective: string;
  readonly successMeasure: string;
  readonly reviewDate: string;
}

export interface PerformanceObjective extends RecordOwnPerformanceObjectiveInput {
  readonly id: string;
  readonly organizationId: OrganizationId;
  readonly workerPrincipalId: PrincipalId;
  readonly recordedAt: Date;
}

export interface RecordOwnPerformanceReviewResponseInput {
  readonly reviewReference: string;
  readonly disputedStatement: string;
  readonly response: string;
}

export interface PerformanceReviewResponse extends RecordOwnPerformanceReviewResponseInput {
  readonly id: string;
  readonly organizationId: OrganizationId;
  readonly workerPrincipalId: PrincipalId;
  readonly recordedAt: Date;
}

export interface ReportOwnLearningAccessBarrierInput {
  readonly assignmentReference: string;
  readonly accessBarrier: string;
}

export interface LearningAccessBarrierReport extends ReportOwnLearningAccessBarrierInput {
  readonly id: string;
  readonly organizationId: OrganizationId;
  readonly workerPrincipalId: PrincipalId;
  readonly status: 'unresolved';
  readonly supportNeeded: true;
  readonly recordedAt: Date;
}
