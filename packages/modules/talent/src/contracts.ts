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

export interface AssignDevelopmentLearningInput {
  readonly workerPrincipalId: PrincipalId;
  readonly learningReference: string;
  readonly purpose: string;
  readonly dueDate: string;
}

export interface LearningAssignment extends AssignDevelopmentLearningInput {
  readonly id: string;
  readonly organizationId: OrganizationId;
  readonly assignedByPrincipalId: PrincipalId;
  readonly assignedAt: Date;
}

export interface ReviewLearningAssignmentStatusInput {
  readonly learningReference: string;
}

export interface LearningAssignmentStatus {
  readonly assignmentId: string;
  readonly workerPrincipalId: PrincipalId;
  readonly status: 'completed' | 'pending' | 'blocked';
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

export interface RecordPerformanceRecordCorrectionInput {
  readonly recordReference: string;
  readonly disputedStatement: string;
  readonly correctedStatement: string;
}

export interface PerformanceRecordCorrectionHistoryEntry {
  readonly previousStatement: string;
  readonly correctedStatement: string;
  readonly correctedByPrincipalId: PrincipalId;
  readonly correctedAt: Date;
}

export interface PerformanceRecordCorrection {
  readonly id: string;
  readonly organizationId: OrganizationId;
  readonly recordReference: string;
  readonly currentStatement: string;
  readonly correctionHistory: readonly PerformanceRecordCorrectionHistoryEntry[];
}

export interface CompletePerformanceReviewInput {
  readonly workerPrincipalId: PrincipalId;
  readonly objectiveReference: string;
  readonly reviewReference: string;
  readonly feedbackDate: string;
  readonly evidence: string;
  readonly outcome: string;
  readonly agreedNextSteps: string;
}

export interface PerformanceReviewObjectiveContext {
  readonly objective: string;
  readonly successMeasure: string;
  readonly reviewDate: string;
}

export interface PerformanceReviewWorkerComment {
  readonly disputedStatement: string;
  readonly response: string;
}

export interface PerformanceReview extends CompletePerformanceReviewInput {
  readonly id: string;
  readonly organizationId: OrganizationId;
  readonly managerPrincipalId: PrincipalId;
  readonly objective: PerformanceReviewObjectiveContext;
  readonly workerComments: readonly PerformanceReviewWorkerComment[];
  readonly recordedAt: Date;
}

export interface RecordQualificationEvidenceInput {
  readonly workerPrincipalId: PrincipalId;
  readonly qualification: string;
  readonly sourceReference: string;
  readonly validFrom: string;
  readonly validUntil: string;
}

export interface QualificationEvidence extends RecordQualificationEvidenceInput {
  readonly id: string;
}

export interface QualificationEvidenceStatus extends QualificationEvidence {
  readonly status: 'upcoming' | 'current' | 'expired';
}

export type CriticalSuccessionRole = { roleId: string; title: string };
export type SuccessionEvidence = {
  roleId: string;
  kind: 'readiness_assessment' | 'confirmed_appointment';
  recordReference: string;
};
export type SuccessionCoverage = CriticalSuccessionRole & {
  readinessAssessments: readonly string[];
  confirmedAppointments: readonly string[];
};

export type PerformanceHandoffInput = { workerPrincipalId: string };
export type RecordPerformanceFeedbackInput = PerformanceHandoffInput & {
  objectiveId: string;
  feedback: string;
  feedbackDate: string;
};
export type PerformanceHandoff = {
  objectives: readonly {
    id: string;
    objective: string;
    successMeasure: string;
    reviewDate: string;
    authorPrincipalId: string;
    recordedAt: Date;
  }[];
  feedback: readonly {
    objectiveId: string;
    feedback: string;
    feedbackDate: string;
    authorPrincipalId: string;
    recordedAt: Date;
  }[];
};

export type MissedObjectiveInput = PerformanceHandoffInput & { objectiveId: string };
export type RecordMissedObjectiveInput = MissedObjectiveInput & {
  contextNote?: string;
  changedPriorities?: string;
};
export type MissedObjectiveOutcome = MissedObjectiveInput & {
  status: 'missed_deadline';
  deadline: string;
  contextNote: string | null;
  changedPriorities: string | null;
  recordedBy: string;
  recordedAt: Date;
};
