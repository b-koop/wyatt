export { isCurrentReportingManager } from './infrastructure/is-current-reporting-manager.ts';
import { getAnalyticsRetentionReview, recordAnalyticsRetentionDecision, registerAnalyticsRetention } from './application/analytics-retention.ts';
import { PostgresAnalyticsRetentionRepository } from './infrastructure/postgres-analytics-retention-repository.ts';
export type { AnalyticsRetentionDecisionInput, AnalyticsRetentionReview, AnalyticsRetentionRule } from './application/analytics-retention.ts';
import {
  getWorkforceReportAccessDecision, readAuthorizedWorkforceReport, requestWorkforceReportAccess, reviewWorkforceReportAccess,
} from './application/workforce-report-access.ts';
import { PostgresWorkforceReportAccessRepository } from './infrastructure/postgres-workforce-report-access-repository.ts';
export type {
  RequestWorkforceReportAccessInput, WorkforceReportAccessDecision, WorkforceReportAccessRequestId, WorkforceReportAssignmentDetail,
} from './application/workforce-report-access.ts';
import { getOwnTeamPlanningReport } from './application/team-planning-report.ts';
export type { TeamPlanningReport } from './application/team-planning-report.ts';
import { presentAggregateTrend, recordAggregateActionReview, recordSolelyAutomatedDecisionAssessment } from './application/aggregate-action-review.ts';
import { PostgresAggregateActionReviewRepository } from './infrastructure/postgres-aggregate-action-review-repository.ts';
export type { AggregateTrendPresentation, PresentAggregateTrendInput, RecordAggregateActionReviewInput, SolelyAutomatedAssessmentInput } from './application/aggregate-action-review.ts';
import { prepareWorkforceReportExport } from './application/workforce-report-export.ts';
export type { PrepareWorkforceReportExportInput, WorkforceReportExport } from './application/workforce-report-export.ts';
import { prepareTurnoverDefinitionDispute, listAssignedTurnoverDefinitionDisputes } from './application/turnover-definition-dispute.ts';
import { PostgresTurnoverDefinitionDisputeRepository } from './infrastructure/postgres-turnover-definition-dispute-repository.ts';
export type { PrepareTurnoverDefinitionDisputeInput, TurnoverDefinitionDispute } from './application/turnover-definition-dispute.ts';
import { prepareOccupationStaffingReport, reviewOccupationSourceDisputes } from './application/occupation-staffing-report.ts';
export type { OccupationSourceDisputeReview, OccupationStaffingReport } from './application/occupation-staffing-report.ts';
import { prepareWorkforceTableForSharing } from './application/workforce-table-sharing.ts';
export type { PrepareWorkforceTableForSharingInput, WorkforceTableSharingDraft } from './application/workforce-table-sharing.ts';
import { prepareStaffingReport } from './application/staffing-report.ts';
import { PostgresStaffingReportReader } from './infrastructure/postgres-staffing-report-reader.ts';
export type { PrepareStaffingReportInput, StaffingReport } from './application/staffing-report.ts';
import { submitOwnContractorEvidenceCorrection, getOwnContractorEvidenceCorrectionStatus, askOwnContractorDetailPurpose, readContractorEvidence, reviewContractorEvidence, requestContractorDetail, submitOwnContractorDetail, listContractorDetailRequestStatuses } from './application/contractor-detail-request.ts';
import { PostgresContractorDetailRequestRepository } from './infrastructure/postgres-contractor-detail-request-repository.ts';
export type { ContractorEvidenceCorrectionStatus, ContractorDetailPurposeQuestion, ContractorEvidenceStatus, ReviewContractorEvidenceInput, RequestContractorDetailInput, SubmitOwnContractorDetailInput, ContractorDetailRequestStatus } from './application/contractor-detail-request.ts';
import { requestWorkerMobilityFollowup, listWorkerMobilityFollowups, correctWorkerMobilityRequest, recordWorkerMobilityArrangement, submitWorkerMobilityRequest, getOwnWorkerMobilityRequest, updateLocalWorkReviewHandoff, listOverdueLocalWorkReviews, reassessCrossBorderWork, recordCrossBorderWorkApproval, designateLocalWorkReviewOwner, getCrossBorderWorkReview, recordCrossBorderWorkProposal } from './application/cross-border-work-review.ts';
import { PostgresCrossBorderWorkReviewRepository } from './infrastructure/postgres-cross-border-work-review-repository.ts';
export type { WorkerMobilityFollowup, CorrectWorkerMobilityRequestInput, RecordWorkerMobilityArrangementInput, SubmitWorkerMobilityRequestInput, WorkerMobilityRequest, OverdueLocalWorkReview, UpdateLocalWorkReviewHandoffInput, ReassessCrossBorderWorkInput, RecordCrossBorderWorkApprovalInput, CrossBorderWorkProposalInput, CrossBorderWorkReview, DesignateLocalWorkReviewOwnerInput } from './application/cross-border-work-review.ts';
import { escalateEmployeeConcernRisk, designateUrgentSafetyResponder, escalateUrgentSafetyConcern, listUrgentSafetyAlerts } from './application/urgent-safety-escalation.ts';
import { PostgresUrgentSafetyRepository } from './infrastructure/postgres-urgent-safety-repository.ts';
export type { EscalateEmployeeConcernRiskInput, DesignateUrgentSafetyResponderInput, EscalateUrgentSafetyConcernInput, UrgentSafetyAlert } from './application/urgent-safety-escalation.ts';
import { listAccessibleConcernsForTriage, getAlternateConcernContact, submitAccessibleConcern } from './application/accessible-concern-intake.ts';
import { PostgresAccessibleConcernRepository } from './infrastructure/postgres-accessible-concern-repository.ts';
export type { AccessibleConcernForTriage, AlternateConcernContact, SubmitAccessibleConcernInput } from './application/accessible-concern-intake.ts';
import { inviteToGrievanceMeeting, requestGrievanceMeetingCompanion, respondToGrievanceMeetingCompanion, getGrievanceMeetingCompanion } from './application/grievance-meeting-companion.ts';
import { PostgresGrievanceMeetingCompanionRepository } from './infrastructure/postgres-grievance-meeting-companion-repository.ts';
export type { GrievanceMeetingCompanion, InviteToGrievanceMeetingInput, RequestGrievanceMeetingCompanionInput, RespondToGrievanceMeetingCompanionInput } from './application/grievance-meeting-companion.ts';
import { submitEmployeeGrievanceAppeal, assignEmployeeGrievanceAppeal, getEmployeeGrievanceAppealForReview, getOwnEmployeeGrievanceOutcome, publishEmployeeGrievanceOutcome, recordEmployeeGrievanceOutcome, getEmployeeGrievanceForAssessment, submitEmployeeGrievance } from './application/employee-grievance.ts';
import { PostgresEmployeeGrievanceRepository } from './infrastructure/postgres-employee-grievance-repository.ts';
export type { SubmitEmployeeGrievanceAppealInput, AssignEmployeeGrievanceAppealInput, EmployeeGrievanceAppealForReview, EmployeeGrievanceOutcome, RecordEmployeeGrievanceOutcomeInput, EmployeeGrievanceForAssessment, SubmitEmployeeGrievanceInput } from './application/employee-grievance.ts';
import { getEmployeeManagerConcernEvidence, preserveEmployeeConcernForCharge, recordEmployeeConcernChargeDisposition, publishEmployeeConcernInvestigationUpdate, recordEmployeeConcernAssessment, discloseEmployeeConcernConflict, listEmployeeConcernConflictReferrals, reassignEmployeeConcern, acknowledgeEmployeeManagerConcern, getOwnEmployeeConcernConfidentialityNotice, sendEmployeeConcernConfidentialityNotice, routeEmployeeManagerConcern, reportPossibleRetaliation, listRetaliationReportsForAssessment, addEmployeeManagerConcernEvidence, designateEmployeeConcernContact, getEmployeeManagerConcernForTriage, getOwnEmployeeManagerConcern, submitEmployeeManagerConcern } from './application/employee-manager-concern.ts';
import { PostgresEmployeeManagerConcernRepository } from './infrastructure/postgres-employee-manager-concern-repository.ts';
export type { EmployeeManagerConcernEvidence, PreserveEmployeeConcernForChargeInput, RecordEmployeeConcernChargeDispositionInput, PublishEmployeeConcernInvestigationUpdateInput, RecordEmployeeConcernAssessmentInput, DiscloseEmployeeConcernConflictInput, EmployeeConcernConflictReferral, ReassignEmployeeConcernInput, EmployeeConcernConfidentialityNotice, RouteEmployeeManagerConcernInput, EmployeeRetaliationReport, ReportPossibleRetaliationInput, AddEmployeeManagerConcernEvidenceInput, EmployeeManagerConcernEvidenceReceipt, DesignateEmployeeConcernContactInput, EmployeeManagerConcernForTriage, EmployeeManagerConcernReceipt, SubmitEmployeeManagerConcernInput } from './application/employee-manager-concern.ts';
import { reviewEmployeeWrittenParticulars } from './application/employee-written-particulars-review.ts';
export type { EmployeeWrittenParticularsReview, ReviewEmployeeWrittenParticularsInput } from './application/employee-written-particulars-review.ts';
import { getOwnEmployeeAgreementAmendment, proposeEmployeeAgreementAmendment, publishEmployeeAgreementAmendment } from './application/employee-agreement-amendment.ts';
import { PostgresEmployeeAgreementAmendmentRepository } from './infrastructure/postgres-employee-agreement-amendment-repository.ts';
export type { OwnEmployeeAgreementAmendment, ProposeEmployeeAgreementAmendmentInput } from './application/employee-agreement-amendment.ts';
import { getOwnEmployeeAgreementSignatureFailure, reportEmployeeAgreementSignatureFailure, declineEmployeeAgreement, getOwnEmployeeAgreementDecline, getOwnEmployeeAgreementSignature, signEmployeeAgreement } from './application/employee-agreement-signature.ts';
import { PostgresEmployeeAgreementSignatureRepository } from './infrastructure/postgres-employee-agreement-signature-repository.ts';
export type { EmployeeAgreementSignatureFailure, ReportEmployeeAgreementSignatureFailureInput, EmployeeAgreementDecline, EmployeeAgreementSignature, SignEmployeeAgreementInput } from './application/employee-agreement-signature.ts';
import { sendApprovedEmployeeAgreement, reviewEmployeeAgreementLocation, getOwnEmployeeAgreementTerms, publishEmployeeAgreementTerms, getEmployeeAgreementDraft, recordEmployeeAgreementDraft } from './application/employee-agreement-draft.ts';
import { PostgresEmployeeAgreementDraftRepository } from './infrastructure/postgres-employee-agreement-draft-repository.ts';
export type { EmployeeAgreementSignatureRequest, SendApprovedEmployeeAgreementInput, EmployeeAgreementLocationReview, OwnEmployeeAgreementTerms, EmployeeAgreementDraft, RecordEmployeeAgreementDraftInput } from './application/employee-agreement-draft.ts';
import { compareOwnContractorAgreementAmendments, publishContractorAgreementAmendment, getContractorAgreementAmendment, proposeContractorAgreementAmendment } from './application/contractor-agreement-amendment.ts';
import { PostgresContractorAgreementAmendmentRepository } from './infrastructure/postgres-contractor-agreement-amendment-repository.ts';
export type { CompareContractorAgreementAmendmentsInput, ContractorAgreementAmendmentComparison, ContractorAgreementAmendment, ProposeContractorAgreementAmendmentInput } from './application/contractor-agreement-amendment.ts';
import { getContractorAgreementStatus, getContractorAgreementDraft, getOwnContractorAgreementTerms, publishContractorAgreementTerms, recordContractorAgreementDraft } from './application/contractor-agreement-draft.ts';
import { PostgresContractorAgreementDraftRepository } from './infrastructure/postgres-contractor-agreement-draft-repository.ts';
export type { ContractorAgreementStatus, ContractorAgreementDraft, OwnContractorAgreementTerms, RecordContractorAgreementDraftInput } from './application/contractor-agreement-draft.ts';
import { reviewAgreementRetention, scheduleAgreementRetention } from './application/agreement-retention-review.ts';
import { PostgresAgreementRetentionRepository } from './infrastructure/postgres-agreement-retention-repository.ts';
export type { AgreementRetentionReview, ScheduleAgreementRetentionInput } from './application/agreement-retention-review.ts';
import { getAgreementDocument, recordAgreementDocument } from './application/agreement-document.ts';
import { PostgresAgreementDocumentRepository } from './infrastructure/postgres-agreement-document-repository.ts';
export type { AgreementDocument, RecordAgreementDocumentInput } from './application/agreement-document.ts';
import { getOwnContractorTerminationNotice, publishContractorTerminationNotice, getAgreementTerminationProposal, proposeAgreementTermination } from './application/agreement-termination-proposal.ts';
import { PostgresAgreementTerminationProposalRepository } from './infrastructure/postgres-agreement-termination-proposal-repository.ts';
export type { OwnContractorTerminationNotice, PublishContractorTerminationNoticeInput, AgreementTerminationProposal, ProposeAgreementTerminationInput } from './application/agreement-termination-proposal.ts';
import { getOwnContractorRenewalProposal, publishContractorRenewalProposal, recordAgreementTerm, reviewAgreementRenewal } from './application/agreement-renewal.ts';
import { PostgresAgreementRenewalRepository } from './infrastructure/postgres-agreement-renewal-repository.ts';
export type { AgreementRenewalReview, OwnContractorRenewalProposal, RecordAgreementTermInput, ReviewAgreementRenewalInput } from './application/agreement-renewal.ts';
import { getEmployeeAgreementCorrection, proposeEmployeeAgreementCorrection } from './application/employee-agreement-correction.ts';
import { PostgresEmployeeAgreementCorrectionRepository } from './infrastructure/postgres-employee-agreement-correction-repository.ts';
export type { EmployeeAgreementCorrection, ProposeEmployeeAgreementCorrectionInput } from './application/employee-agreement-correction.ts';
import { getEmployeeAgreementProgress, recordEmployeeAgreementProgress } from './application/employee-agreement-progress.ts';
import { PostgresEmployeeAgreementProgressRepository } from './infrastructure/postgres-employee-agreement-progress-repository.ts';
export type { EmployeeAgreementProgress, RecordEmployeeAgreementProgressInput } from './application/employee-agreement-progress.ts';
import { reviewHealthContinuation } from './application/health-continuation-review.ts';
export type { ReviewHealthContinuationInput, HealthContinuationReview } from './application/health-continuation-review.ts';
import { decideBenefitElectionDispute, getBenefitElectionDispute, submitBenefitElectionDispute } from './application/benefit-election-dispute.ts';
import { PostgresBenefitElectionDisputeRepository } from './infrastructure/postgres-benefit-election-dispute-repository.ts';
export type { BenefitElectionDispute, DecideBenefitElectionDisputeInput, SubmitBenefitElectionDisputeInput } from './application/benefit-election-dispute.ts';
import { getBenefitEligibilityReview, recordBenefitEligibilityReview } from './application/benefit-eligibility-review.ts';
import { PostgresBenefitEligibilityReviewRepository } from './infrastructure/postgres-benefit-eligibility-review-repository.ts';
export type { BenefitEligibilityReview, BenefitEligibilityReviewTarget, RecordBenefitEligibilityReviewInput } from './application/benefit-eligibility-review.ts';
import {
  confirmRetirementContributionCorrection, getOwnRetirementContributionCorrection,
  getRetirementContributionDiscrepancy, openRetirementContributionDiscrepancy,
} from './application/retirement-contribution-reconciliation.ts';
import { PostgresRetirementContributionReconciliationRepository } from './infrastructure/postgres-retirement-contribution-reconciliation-repository.ts';
export type {
  OpenRetirementContributionDiscrepancyInput, RetirementContributionCorrectionStatus, RetirementContributionDiscrepancy,
} from './application/retirement-contribution-reconciliation.ts';
import { getRetirementContribution, recordRetirementDeposit, recordRetirementWithholding } from './application/retirement-deposit.ts';
import { PostgresRetirementDepositRepository } from './infrastructure/postgres-retirement-deposit-repository.ts';
export type { RecordRetirementDepositInput, RecordRetirementWithholdingInput, RetirementContribution } from './application/retirement-deposit.ts';
import { applyBenefitDeduction, authorizeBenefitDeduction, getBenefitDeductionResult, listOwnBenefitDeductionHolds, reconcileBenefitDeduction } from './application/benefit-deduction.ts';
import { PostgresBenefitDeductionRepository } from './infrastructure/postgres-benefit-deduction-repository.ts';
export type { ApplyBenefitDeductionInput, AuthorizeBenefitDeductionInput, BenefitDeductionResult, BenefitDeductionHold, BenefitDeductionReconciliation, ReconcileBenefitDeductionInput } from './application/benefit-deduction.ts';
import {
  getOwnRetirementDeferralChange, registerRetirementDeferralTerms, submitRetirementDeferralChange,
} from './application/retirement-deferral.ts';
import { PostgresRetirementDeferralRepository } from './infrastructure/postgres-retirement-deferral-repository.ts';
export type { RegisterRetirementDeferralTermsInput, RetirementDeferralChange, SubmitRetirementDeferralChangeInput } from './application/retirement-deferral.ts';
import {
  getDependentEligibilityEvidenceProgress, getDependentEligibilityEvidenceForReview, getOwnDependentEligibilityEvidence,
  reviewDependentEligibilityEvidence, submitDependentEligibilityEvidence,
} from './application/dependent-eligibility-evidence.ts';
import { PostgresDependentEligibilityEvidenceRepository } from './infrastructure/postgres-dependent-eligibility-evidence-repository.ts';
export type {
  DependentEligibilityEvidenceProgress, DependentEligibilityEvidenceCandidate, DependentEligibilityEvidenceStatus,
  ReviewDependentEligibilityEvidenceInput, SubmitDependentEligibilityEvidenceInput,
} from './application/dependent-eligibility-evidence.ts';
import { getOwnEmployeeEnrollment, publishEmployeeEnrollment, submitEmployeeEnrollmentElection, getOwnEmployeeEnrollmentElection, reportEmployeeEnrollmentLifeEvent, getOwnEmployeeEnrollmentLifeEvent, requestEmployeeEnrollmentElectionCorrection, getOwnEmployeeEnrollmentElectionCorrection, issueEmployeeEnrollmentDeadlineNotice, getOwnEmployeeEnrollmentDeadlineNotice } from './application/employee-enrollment.ts';
import { PostgresEmployeeEnrollmentRepository } from './infrastructure/postgres-employee-enrollment-repository.ts';
export type { EmployeeEnrollment, EnrollmentPlanTerms, PublishEmployeeEnrollmentInput, EmployeeEnrollmentElection, SubmitEmployeeEnrollmentElectionInput, ElectionTerms, LifeEventRule, EmployeeEnrollmentLifeEventReport, ReportEmployeeEnrollmentLifeEventInput, RequestEmployeeEnrollmentElectionCorrectionInput, EmployeeEnrollmentElectionCorrectionView, IssueEmployeeEnrollmentDeadlineNoticeInput, EmployeeEnrollmentDeadlineNotice } from './application/employee-enrollment.ts';
import { err, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { DatabaseTransaction } from '@wyatt/db';
import { establishOrganizationStructure as establish, listOrganizationStructure as list } from './application/establish-organization-structure.ts';
import { createEmployeeProfile as createProfile } from './application/create-employee-profile.ts';
import { PostgresOrganizationStructureRepository } from './infrastructure/postgres-organization-structure-repository.ts';
import { PostgresEmployeeProfileRepository } from './infrastructure/postgres-employee-profile-repository.ts';
import {
  createContractorProfile as createContractor,
  listPendingContractorClassificationReviews as listPendingContractorReviews,
} from './application/create-contractor-profile.ts';
import { getOwnContractorProfile, linkContractorProfileAccount, submitContractorProfileCorrectionRequest, getOwnContractorProfileCorrectionRequest, listContractorProfileCorrectionRequests, reviewContractorProfile } from './application/contractor-self-profile.ts';
export type { ContractorSelfProfile, ContractorProfileReview, LinkContractorProfileAccountInput, ContractorProfileCorrectionRequest, SubmitContractorProfileCorrectionRequestInput } from './application/contractor-self-profile.ts';
import {
  decideEmployeeInformationRequest, getOwnEmployeeInformationRequest,
  listEmployeeInformationRequestsForReview, submitEmployeeInformationRequest,
} from './application/employee-information-request.ts';
import { PostgresEmployeeInformationRequestRepository } from './infrastructure/postgres-employee-information-request-repository.ts';
export type {
  DecideEmployeeInformationRequestInput, EmployeeInformationRequest, PendingEmployeeInformationRequest,
  SubmitEmployeeInformationRequestInput,
} from './application/employee-information-request.ts';
import { PostgresContractorProfileRepository } from './infrastructure/postgres-contractor-profile-repository.ts';
import { getEmployeeProfile as getProfile } from './application/get-employee-profile.ts';
import {
  listEmployeeProfileAssignmentHistory as listAssignmentHistory,
  updateEmployeeProfileAssignment as updateAssignment,
} from './application/employee-assignment.ts';
import {
  correctEmployeeProfile as correctProfile,
  listEmployeeProfileCorrectionHistory as listCorrectionHistory,
} from './application/employee-correction.ts';
import { reviewEmployeeRecordRetention as reviewRetention } from './application/employee-retention-review.ts';
import {
  getEmployeeProfileConflict as getProfileConflict,
  submitEmployeeProfileConflict as submitProfileConflict,
} from './application/employee-profile-conflict.ts';
import {
  listFutureEmployeeAssignments as listFutureAssignments,
  scheduleFutureEmployeeAssignment as scheduleFutureAssignment,
} from './application/future-employee-assignment.ts';
import { linkEmployeeProfileAccount as linkProfileAccount } from './application/link-employee-profile-account.ts';
import { PostgresEmployeeProfileAccountRepository } from './infrastructure/postgres-employee-profile-account-repository.ts';
import { getOwnEmployeeProfile as getOwnProfile } from './application/get-own-employee-profile.ts';
import {
  applyWorkflowEmployeeProfileCorrectionDecision as applyWorkflowCorrectionDecision,
  decideEmployeeProfileCorrectionRequest as decideCorrectionRequest,
  getOwnEmployeeProfileCorrectionRequest as getOwnCorrectionRequest,
  listPendingEmployeeProfileCorrectionRequests as listPendingCorrectionRequests,
  submitEmployeeProfileCorrectionRequest as submitCorrectionRequest,
  type ApplyWorkflowEmployeeProfileCorrectionDecisionInput,
  type DecideEmployeeProfileCorrectionRequestInput,
  type EmployeeProfileCorrectionField,
  type EmployeeProfileCorrectionRequestOutcome,
  type SubmitEmployeeProfileCorrectionRequestInput,
} from './application/employee-profile-correction-request.ts';
import {
  listEmployeeProfileStatusHistory as listProfileStatusHistory,
  recordEmployeeProfileStatusChange as recordProfileStatusChange,
  type EmployeeProfileStatusChangeInput,
} from './application/employee-profile-status-change.ts';
import { PostgresEmployeeProfileStatusRepository } from './infrastructure/postgres-employee-profile-status-repository.ts';
export type {
  EmployeeProfileStatus,
  EmployeeProfileStatusTransition,
} from './domain/employee-profile-status.ts';
export type {
  EmployeeProfileStatusChange,
  EmployeeProfileStatusChangeInput,
} from './application/employee-profile-status-change.ts';
export type { EmployeeSelfProfile } from './application/get-own-employee-profile.ts';
export type { EmployeeProfileAccountLink, LinkEmployeeProfileAccountInput } from './application/link-employee-profile-account.ts';
export type {
  ApplyWorkflowEmployeeProfileCorrectionDecisionInput,
  DecideEmployeeProfileCorrectionRequestInput,
  EmployeeProfileCorrectionDecision,
  EmployeeProfileCorrectionField,
  EmployeeProfileCorrectionRequestOutcome,
  EmployeeProfileCorrectionRequestReview,
  EmployeeProfileCorrectionRequestSubmission,
  SubmitEmployeeProfileCorrectionRequestInput,
} from './application/employee-profile-correction-request.ts';
export { APPLY_WORKFLOW_PROFILE_CORRECTION_PERMISSION } from './application/employee-profile-correction-request.ts';


export interface OrganizationUnit {
  readonly id: string;
  readonly name: string;
  readonly updateOwnerName: string;
}

export interface WorkforcePosition {
  readonly id: string;
  readonly organizationUnitId: string;
  readonly name: string;
  readonly updateOwnerName: string;
}

export interface OrganizationStructure {
  readonly organizationUnit: OrganizationUnit;
  readonly position: WorkforcePosition;
}

export interface OrganizationStructureCollection {
  readonly organizationUnits: readonly OrganizationUnit[];
  readonly positions: readonly WorkforcePosition[];
}

export interface EstablishOrganizationStructureInput {
  readonly organizationUnit: { readonly name: string; readonly updateOwnerName: string };
  readonly position: { readonly name: string; readonly updateOwnerName: string };
}
export interface CreateEmployeeProfileInput {
  readonly personId: string;
  readonly role: string;
  readonly managerId: string;
  readonly workLocation?: string;
  readonly engagementCategory: string;
  readonly occupation: string;
  readonly jobTitle: string;
}

export interface EmployeeProfile extends CreateEmployeeProfileInput {
  readonly id: string;
  readonly organizationId: string;
}

export interface GetEmployeeProfileInput {
  readonly profileId: string;
}

export interface UpdateEmployeeProfileAssignmentInput {
  readonly profileId: string;
  readonly managerId: string;
  readonly workLocation: string;
}

export interface EmployeeProfileAssignmentHistory {
  readonly id: string;
  readonly profileId: string;
  readonly previousManagerId: string;
  readonly previousWorkLocation?: string;
  readonly recordedAt: Date;
}

export interface CorrectEmployeeProfileInput {
  readonly profileId: string;
  readonly decisionDate: string;
  readonly correctedProfile: CreateEmployeeProfileInput;
}

export interface EmployeeProfileCorrectionRecord {
  readonly id: string;
  readonly profileId: string;
  readonly decisionDate: string;
  readonly previousProfile: EmployeeProfile;
  readonly correctedProfile: EmployeeProfile;
  readonly recordedAt: Date;
}
export interface EmployeeRetentionReviewInput {
  readonly profileId: string;
  readonly reviewDate: string;
  readonly retentionBasis: string;
  readonly reviewOutcome: string;
}

export interface EmployeeRetentionReviewRecord extends EmployeeRetentionReviewInput {
  readonly id: string;
  readonly recordedAt: Date;
}
export interface EmployeeProfileConflictValues {
  readonly managerId: string;
  readonly workLocation: string;
}

export interface SubmitEmployeeProfileConflictInput {
  readonly profileId: string;
  readonly existingValues: EmployeeProfileConflictValues;
  readonly existingSource: string;
  readonly proposedValues: EmployeeProfileConflictValues;
  readonly proposedSource: string;
}

export interface EmployeeProfileConflict extends SubmitEmployeeProfileConflictInput {
  readonly id: string;
  readonly recordedAt: Date;
}


export interface ScheduleFutureEmployeeAssignmentInput {
  readonly profileId: string;
  readonly effectiveDate: string;
  readonly managerId: string;
  readonly workLocation: string;
}

export interface FutureEmployeeAssignment extends ScheduleFutureEmployeeAssignmentInput {
  readonly id: string;
  readonly recordedAt: Date;
}
export interface CreateContractorProfileInput {
  readonly personId: string;
  readonly workDetails: string;
  readonly occupation: string;
}

export interface ContractorProfile extends CreateContractorProfileInput {
  readonly id: string;
  readonly organizationId: string;
  readonly engagementCategory: 'contractor';
  readonly legalClassification: null;
  readonly classificationReviewStatus: 'pending';
}

export interface ContractorClassificationReview {
  readonly id: string;
  readonly profileId: string;
  readonly status: 'pending';
}

export interface WorkforceUnitOfWork {
  readonly transaction: unknown;
  readonly context: ExecutionContext;
  readonly approvalGate?: (input: unknown) => Promise<unknown>;
  readonly outbox?: (event: unknown) => Promise<void>;
  readonly workflowApprovalRequest?: (input: { readonly action: string; readonly subjectId: string }) => Promise<void>;
}

export interface WorkforceModule {
  readonly operations: Readonly<Record<string, (ctx: ExecutionContext, input: unknown, uow: WorkforceUnitOfWork) => Promise<Result<unknown>>>>;
}


export function createWorkforceModule(): WorkforceModule {
  return {
    operations: {
      registerAnalyticsRetention: async (context, input, uow) =>
        registerAnalyticsRetention(context, input, new PostgresAnalyticsRetentionRepository(uow.transaction as DatabaseTransaction)),
      getAnalyticsRetentionReview: async (context, input, uow) =>
        getAnalyticsRetentionReview(context, input, new PostgresAnalyticsRetentionRepository(uow.transaction as DatabaseTransaction)),
      recordAnalyticsRetentionDecision: async (context, input, uow) =>
        recordAnalyticsRetentionDecision(context, input, new PostgresAnalyticsRetentionRepository(uow.transaction as DatabaseTransaction)),
      requestWorkforceReportAccess: async (context, input, uow) =>
        requestWorkforceReportAccess(context, input, new PostgresWorkforceReportAccessRepository(uow.transaction as DatabaseTransaction)),
      reviewWorkforceReportAccess: async (context, input, uow) =>
        reviewWorkforceReportAccess(context, input, new PostgresWorkforceReportAccessRepository(uow.transaction as DatabaseTransaction)),
      getWorkforceReportAccessDecision: async (context, input, uow) =>
        getWorkforceReportAccessDecision(context, input, new PostgresWorkforceReportAccessRepository(uow.transaction as DatabaseTransaction)),
      readAuthorizedWorkforceReport: async (context, input, uow) =>
        readAuthorizedWorkforceReport(context, input, new PostgresWorkforceReportAccessRepository(uow.transaction as DatabaseTransaction)),
      presentAggregateTrend: async (context, input, uow) =>
        presentAggregateTrend(context, input, new PostgresAggregateActionReviewRepository(uow.transaction as DatabaseTransaction)),
      recordSolelyAutomatedDecisionAssessment: async (context, input, uow) =>
        recordSolelyAutomatedDecisionAssessment(context, input, new PostgresAggregateActionReviewRepository(uow.transaction as DatabaseTransaction)),
      recordAggregateActionReview: async (context, input, uow) =>
        recordAggregateActionReview(context, input, new PostgresAggregateActionReviewRepository(uow.transaction as DatabaseTransaction)),
      prepareTurnoverDefinitionDispute: async (context, input, uow) =>
        prepareTurnoverDefinitionDispute(context, input, new PostgresTurnoverDefinitionDisputeRepository(uow.transaction as DatabaseTransaction)),
      listAssignedTurnoverDefinitionDisputes: async (context, _input, uow) =>
        listAssignedTurnoverDefinitionDisputes(context, new PostgresTurnoverDefinitionDisputeRepository(uow.transaction as DatabaseTransaction)),
      prepareWorkforceTableForSharing,
      prepareWorkforceReportExport,
      getOwnTeamPlanningReport: async (context, _input, uow) =>
        getOwnTeamPlanningReport(context, new PostgresStaffingReportReader(uow.transaction as DatabaseTransaction)),
      reviewOccupationSourceDisputes: async (context, input, uow) =>
        reviewOccupationSourceDisputes(context, input, new PostgresEmployeeProfileRepository(uow.transaction as DatabaseTransaction)),
      prepareOccupationStaffingReport: async (context, _input, uow) =>
        prepareOccupationStaffingReport(context, new PostgresStaffingReportReader(uow.transaction as DatabaseTransaction)),
      prepareStaffingReport: async (context, input, uow) =>
        prepareStaffingReport(context, input, new PostgresStaffingReportReader(uow.transaction as DatabaseTransaction)),
      askOwnContractorDetailPurpose: async (context, input, uow) =>
        askOwnContractorDetailPurpose(context, input, new PostgresContractorDetailRequestRepository(uow.transaction as DatabaseTransaction)),
      submitOwnContractorEvidenceCorrection: async (context, input, uow) =>
        submitOwnContractorEvidenceCorrection(context, input, new PostgresContractorDetailRequestRepository(uow.transaction as DatabaseTransaction)),
      getOwnContractorEvidenceCorrectionStatus: async (context, input, uow) =>
        getOwnContractorEvidenceCorrectionStatus(context, input, new PostgresContractorDetailRequestRepository(uow.transaction as DatabaseTransaction)),
      requestContractorEvidence: async (context, input, uow) =>
        requestContractorDetail(context, input, new PostgresContractorDetailRequestRepository(uow.transaction as DatabaseTransaction), 'evidence'),
      submitOwnContractorEvidence: async (context, input, uow) =>
        submitOwnContractorDetail(context, input, new PostgresContractorDetailRequestRepository(uow.transaction as DatabaseTransaction), 'evidence'),
      readContractorEvidence: async (context, input, uow) =>
        readContractorEvidence(context, input, new PostgresContractorDetailRequestRepository(uow.transaction as DatabaseTransaction)),
      reviewContractorEvidence: async (context, input, uow) =>
        reviewContractorEvidence(context, input, new PostgresContractorDetailRequestRepository(uow.transaction as DatabaseTransaction)),
      requestContractorDetail: async (context, input, uow) =>
        requestContractorDetail(context, input, new PostgresContractorDetailRequestRepository(uow.transaction as DatabaseTransaction)),
      submitOwnContractorDetail: async (context, input, uow) =>
        submitOwnContractorDetail(context, input, new PostgresContractorDetailRequestRepository(uow.transaction as DatabaseTransaction)),
      listContractorDetailRequestStatuses: async (context, input, uow) =>
        listContractorDetailRequestStatuses(context, input, new PostgresContractorDetailRequestRepository(uow.transaction as DatabaseTransaction)),
      establishOrganizationStructure: async (context, input, uow) => {
        if (!isEstablishOrganizationStructureInput(input)) return err({ code: 'invalid_input' });
        return establish(context, input, new PostgresOrganizationStructureRepository(uow.transaction as DatabaseTransaction));
      },
      listOrganizationStructure: async (context, _input, uow) =>
        list(context, new PostgresOrganizationStructureRepository(uow.transaction as DatabaseTransaction)),
      createEmployeeProfile: async (context, input, uow) => {
        if (!isCreateEmployeeProfileInput(input)) return err({ code: 'invalid_input' });
        return createProfile(context, input, new PostgresEmployeeProfileRepository(uow.transaction as DatabaseTransaction));
      },
      getEmployeeProfile: async (context, input, uow) => {
        if (!isGetEmployeeProfileInput(input)) return err({ code: 'invalid_input' });
        return getProfile(context, input.profileId, new PostgresEmployeeProfileRepository(uow.transaction as DatabaseTransaction));
      },
      updateEmployeeProfileAssignment: async (context, input, uow) => {
        if (!isUpdateEmployeeProfileAssignmentInput(input)) return err({ code: 'invalid_input' });
        return updateAssignment(context, input, new PostgresEmployeeProfileRepository(uow.transaction as DatabaseTransaction));
      },
      listEmployeeProfileAssignmentHistory: async (context, input, uow) => {
        if (!isGetEmployeeProfileInput(input)) return err({ code: 'invalid_input' });
        return listAssignmentHistory(context, input.profileId, new PostgresEmployeeProfileRepository(uow.transaction as DatabaseTransaction));
      },
      correctEmployeeProfile: async (context, input, uow) => {
        if (!isCorrectEmployeeProfileInput(input)) return err({ code: 'invalid_input' });
        return correctProfile(context, input, new PostgresEmployeeProfileRepository(uow.transaction as DatabaseTransaction));
      },
      listEmployeeProfileCorrectionHistory: async (context, input, uow) => {
        if (!isGetEmployeeProfileInput(input)) return err({ code: 'invalid_input' });
        return listCorrectionHistory(context, input.profileId, new PostgresEmployeeProfileRepository(uow.transaction as DatabaseTransaction));
      },
      reviewEmployeeRecordRetention: async (context, input, uow) => {
        if (!isEmployeeRetentionReviewInput(input)) return err({ code: 'invalid_input' });
        return reviewRetention(context, input, new PostgresEmployeeProfileRepository(uow.transaction as DatabaseTransaction));
      },
      submitEmployeeProfileConflict: async (context, input, uow) => {
        if (!isSubmitEmployeeProfileConflictInput(input)) return err({ code: 'invalid_input' });
        return submitProfileConflict(context, input, new PostgresEmployeeProfileRepository(uow.transaction as DatabaseTransaction));
      },
      getEmployeeProfileConflict: async (context, input, uow) => {
        if (!isGetEmployeeProfileConflictInput(input)) return err({ code: 'invalid_input' });
        return getProfileConflict(context, input.conflictId, new PostgresEmployeeProfileRepository(uow.transaction as DatabaseTransaction));
      },
      scheduleFutureEmployeeAssignment: async (context, input, uow) => {
        if (!isScheduleFutureEmployeeAssignmentInput(input)) return err({ code: 'invalid_input' });
        return scheduleFutureAssignment(context, input, new PostgresEmployeeProfileRepository(uow.transaction as DatabaseTransaction));
      },
      listFutureEmployeeAssignments: async (context, input, uow) => {
        if (!isGetEmployeeProfileInput(input)) return err({ code: 'invalid_input' });
        return listFutureAssignments(context, input.profileId, new PostgresEmployeeProfileRepository(uow.transaction as DatabaseTransaction));
      },
      recordEmployeeProfileStatusChange: async (context, input, uow) => {
        if (!isEmployeeProfileStatusChangeInput(input)) return err({ code: 'invalid_input' });
        return recordProfileStatusChange(
          context,
          input,
          new PostgresEmployeeProfileStatusRepository(uow.transaction as DatabaseTransaction),
        );
      },
      listEmployeeProfileStatusHistory: async (context, input, uow) => {
        if (!isGetEmployeeProfileInput(input)) return err({ code: 'invalid_input' });
        return listProfileStatusHistory(
          context,
          input.profileId,
          new PostgresEmployeeProfileStatusRepository(uow.transaction as DatabaseTransaction),
        );
      },
      linkEmployeeProfileAccount: async (context, input, uow) =>
        linkProfileAccount(context, input, new PostgresEmployeeProfileAccountRepository(uow.transaction as DatabaseTransaction)),
      decideEmployeeInformationRequest: async (context, input, uow) =>
        decideEmployeeInformationRequest(context, input, new PostgresEmployeeInformationRequestRepository(uow.transaction as DatabaseTransaction)),
      getOwnEmployeeInformationRequest: async (context, input, uow) =>
        getOwnEmployeeInformationRequest(context, input, new PostgresEmployeeInformationRequestRepository(uow.transaction as DatabaseTransaction)),
      listEmployeeInformationRequestsForReview: async (context, _input, uow) =>
        listEmployeeInformationRequestsForReview(context, new PostgresEmployeeInformationRequestRepository(uow.transaction as DatabaseTransaction)),
      submitEmployeeInformationRequest: async (context, input, uow) =>
        submitEmployeeInformationRequest(context, input, new PostgresEmployeeInformationRequestRepository(uow.transaction as DatabaseTransaction)),
      submitEmployeeEnrollmentElection: async (context, input, uow) =>
        submitEmployeeEnrollmentElection(context, input, new PostgresEmployeeEnrollmentRepository(uow.transaction as DatabaseTransaction)),
      getOwnEmployeeEnrollmentElection: async (context, input, uow) =>
        getOwnEmployeeEnrollmentElection(context, input, new PostgresEmployeeEnrollmentRepository(uow.transaction as DatabaseTransaction)),
      reportEmployeeEnrollmentLifeEvent: async (context, input, uow) =>
        reportEmployeeEnrollmentLifeEvent(context, input, new PostgresEmployeeEnrollmentRepository(uow.transaction as DatabaseTransaction)),
      getOwnEmployeeEnrollmentLifeEvent: async (context, input, uow) =>
        getOwnEmployeeEnrollmentLifeEvent(context, input, new PostgresEmployeeEnrollmentRepository(uow.transaction as DatabaseTransaction)),
      getDependentEligibilityEvidenceProgress: async (context, input, uow) =>
        getDependentEligibilityEvidenceProgress(context, input, new PostgresDependentEligibilityEvidenceRepository(uow.transaction as DatabaseTransaction)),
      getDependentEligibilityEvidenceForReview: async (context, input, uow) =>
        getDependentEligibilityEvidenceForReview(context, input, new PostgresDependentEligibilityEvidenceRepository(uow.transaction as DatabaseTransaction)),
      getOwnDependentEligibilityEvidence: async (context, input, uow) =>
        getOwnDependentEligibilityEvidence(context, input, new PostgresDependentEligibilityEvidenceRepository(uow.transaction as DatabaseTransaction)),
      reviewDependentEligibilityEvidence: async (context, input, uow) =>
        reviewDependentEligibilityEvidence(context, input, new PostgresDependentEligibilityEvidenceRepository(uow.transaction as DatabaseTransaction)),
      submitDependentEligibilityEvidence: async (context, input, uow) =>
        submitDependentEligibilityEvidence(context, input, new PostgresDependentEligibilityEvidenceRepository(uow.transaction as DatabaseTransaction)),
      requestEmployeeEnrollmentElectionCorrection: async (context, input, uow) =>
        requestEmployeeEnrollmentElectionCorrection(context, input, new PostgresEmployeeEnrollmentRepository(uow.transaction as DatabaseTransaction)),
      getOwnEmployeeEnrollmentElectionCorrection: async (context, input, uow) =>
        getOwnEmployeeEnrollmentElectionCorrection(context, input, new PostgresEmployeeEnrollmentRepository(uow.transaction as DatabaseTransaction)),
      getOwnRetirementDeferralChange: async (context, input, uow) =>
        getOwnRetirementDeferralChange(context, input, new PostgresRetirementDeferralRepository(uow.transaction as DatabaseTransaction)),
      registerRetirementDeferralTerms: async (context, input, uow) =>
        registerRetirementDeferralTerms(context, input, new PostgresRetirementDeferralRepository(uow.transaction as DatabaseTransaction)),
      submitRetirementDeferralChange: async (context, input, uow) =>
        submitRetirementDeferralChange(context, input, new PostgresRetirementDeferralRepository(uow.transaction as DatabaseTransaction)),
      applyBenefitDeduction: async (context, input, uow) =>
        applyBenefitDeduction(context, input, new PostgresBenefitDeductionRepository(uow.transaction as DatabaseTransaction)),
      authorizeBenefitDeduction: async (context, input, uow) =>
        authorizeBenefitDeduction(context, input, new PostgresBenefitDeductionRepository(uow.transaction as DatabaseTransaction)),
      listOwnBenefitDeductionHolds: async (context, _input, uow) =>
        listOwnBenefitDeductionHolds(context, new PostgresBenefitDeductionRepository(uow.transaction as DatabaseTransaction)),
      reconcileBenefitDeduction: async (context, input, uow) =>
        reconcileBenefitDeduction(context, input, new PostgresBenefitDeductionRepository(uow.transaction as DatabaseTransaction)),
      getBenefitDeductionResult: async (context, input, uow) =>
        getBenefitDeductionResult(context, input, new PostgresBenefitDeductionRepository(uow.transaction as DatabaseTransaction)),
      getRetirementContribution: async (context, input, uow) =>
        getRetirementContribution(context, input, new PostgresRetirementDepositRepository(uow.transaction as DatabaseTransaction)),
      recordRetirementDeposit: async (context, input, uow) =>
        recordRetirementDeposit(context, input, new PostgresRetirementDepositRepository(uow.transaction as DatabaseTransaction)),
      recordRetirementWithholding: async (context, input, uow) =>
        recordRetirementWithholding(context, input, new PostgresRetirementDepositRepository(uow.transaction as DatabaseTransaction)),
      confirmRetirementContributionCorrection: async (context, input, uow) =>
        confirmRetirementContributionCorrection(context, input, new PostgresRetirementContributionReconciliationRepository(uow.transaction as DatabaseTransaction)),
      getOwnRetirementContributionCorrection: async (context, input, uow) =>
        getOwnRetirementContributionCorrection(context, input, new PostgresRetirementContributionReconciliationRepository(uow.transaction as DatabaseTransaction)),
      getRetirementContributionDiscrepancy: async (context, input, uow) =>
        getRetirementContributionDiscrepancy(context, input, new PostgresRetirementContributionReconciliationRepository(uow.transaction as DatabaseTransaction)),
      openRetirementContributionDiscrepancy: async (context, input, uow) =>
        openRetirementContributionDiscrepancy(context, input, new PostgresRetirementContributionReconciliationRepository(uow.transaction as DatabaseTransaction)),
      getBenefitEligibilityReview: async (context, input, uow) =>
        getBenefitEligibilityReview(context, input, new PostgresBenefitEligibilityReviewRepository(uow.transaction as DatabaseTransaction)),
      proposeEmployeeAgreementCorrection: async (context, input, uow) =>
        proposeEmployeeAgreementCorrection(context, input, new PostgresEmployeeAgreementCorrectionRepository(uow.transaction as DatabaseTransaction)),
      getEmployeeAgreementCorrection: async (context, input, uow) =>
        getEmployeeAgreementCorrection(context, input, new PostgresEmployeeAgreementCorrectionRepository(uow.transaction as DatabaseTransaction)),
      publishContractorTerminationNotice: async (context, input, uow) =>
        publishContractorTerminationNotice(context, input, new PostgresAgreementTerminationProposalRepository(uow.transaction as DatabaseTransaction)),
      getOwnContractorTerminationNotice: async (context, input, uow) =>
        getOwnContractorTerminationNotice(context, input, new PostgresAgreementTerminationProposalRepository(uow.transaction as DatabaseTransaction)),
      proposeAgreementTermination: async (context, input, uow) =>
        proposeAgreementTermination(context, input, new PostgresAgreementTerminationProposalRepository(uow.transaction as DatabaseTransaction)),
      getAgreementTerminationProposal: async (context, input, uow) =>
        getAgreementTerminationProposal(context, input, new PostgresAgreementTerminationProposalRepository(uow.transaction as DatabaseTransaction)),
      scheduleAgreementRetention: async (context, input, uow) =>
        scheduleAgreementRetention(context, input, new PostgresAgreementRetentionRepository(uow.transaction as DatabaseTransaction)),
      reviewAgreementRetention: async (context, input, uow) =>
        reviewAgreementRetention(context, input, new PostgresAgreementRetentionRepository(uow.transaction as DatabaseTransaction)),
      publishContractorAgreementTerms: async (context, input, uow) =>
        publishContractorAgreementTerms(context, input, new PostgresContractorAgreementDraftRepository(uow.transaction as DatabaseTransaction), uow.approvalGate),
      getContractorAgreementStatus: async (context, input, uow) =>
        getContractorAgreementStatus(context, input, new PostgresContractorAgreementDraftRepository(uow.transaction as DatabaseTransaction)),
      getOwnContractorAgreementTerms: async (context, input, uow) =>
        getOwnContractorAgreementTerms(context, input, new PostgresContractorAgreementDraftRepository(uow.transaction as DatabaseTransaction)),
      publishContractorAgreementAmendment: async (context, input, uow) =>
        publishContractorAgreementAmendment(context, input, new PostgresContractorAgreementAmendmentRepository(uow.transaction as DatabaseTransaction), uow.approvalGate),
      compareOwnContractorAgreementAmendments: async (context, input, uow) =>
        compareOwnContractorAgreementAmendments(context, input, new PostgresContractorAgreementAmendmentRepository(uow.transaction as DatabaseTransaction)),
      proposeContractorAgreementAmendment: async (context, input, uow) =>
        proposeContractorAgreementAmendment(context, input, new PostgresContractorAgreementAmendmentRepository(uow.transaction as DatabaseTransaction)),
      getContractorAgreementAmendment: async (context, input, uow) =>
        getContractorAgreementAmendment(context, input, new PostgresContractorAgreementAmendmentRepository(uow.transaction as DatabaseTransaction)),
      recordContractorAgreementDraft: async (context, input, uow) =>
        recordContractorAgreementDraft(context, input, new PostgresContractorAgreementDraftRepository(uow.transaction as DatabaseTransaction)),
      getContractorAgreementDraft: async (context, input, uow) =>
        getContractorAgreementDraft(context, input, new PostgresContractorAgreementDraftRepository(uow.transaction as DatabaseTransaction)),
      recordAgreementDocument: async (context, input, uow) =>
        recordAgreementDocument(context, input, new PostgresAgreementDocumentRepository(uow.transaction as DatabaseTransaction)),
      getAgreementDocument: async (context, input, uow) =>
        getAgreementDocument(context, input, new PostgresAgreementDocumentRepository(uow.transaction as DatabaseTransaction)),
      recordAgreementTerm: async (context, input, uow) =>
        recordAgreementTerm(context, input, new PostgresAgreementRenewalRepository(uow.transaction as DatabaseTransaction)),
      publishContractorRenewalProposal: async (context, input, uow) =>
        publishContractorRenewalProposal(context, input, new PostgresAgreementRenewalRepository(uow.transaction as DatabaseTransaction), uow.approvalGate),
      getOwnContractorRenewalProposal: async (context, input, uow) =>
        getOwnContractorRenewalProposal(context, input, new PostgresAgreementRenewalRepository(uow.transaction as DatabaseTransaction)),
      reviewAgreementRenewal: async (context, input, uow) =>
        reviewAgreementRenewal(context, input, new PostgresAgreementRenewalRepository(uow.transaction as DatabaseTransaction)),
      proposeEmployeeAgreementAmendment: async (context, input, uow) =>
        proposeEmployeeAgreementAmendment(context, input, new PostgresEmployeeAgreementAmendmentRepository(uow.transaction as DatabaseTransaction)),
      publishEmployeeAgreementAmendment: async (context, input, uow) =>
        publishEmployeeAgreementAmendment(context, input, new PostgresEmployeeAgreementAmendmentRepository(uow.transaction as DatabaseTransaction), uow.approvalGate),
      getOwnEmployeeAgreementAmendment: async (context, input, uow) =>
        getOwnEmployeeAgreementAmendment(context, input, new PostgresEmployeeAgreementAmendmentRepository(uow.transaction as DatabaseTransaction)),
      designateEmployeeConcernContact: async (context, input, uow) =>
        designateEmployeeConcernContact(context, input, new PostgresEmployeeManagerConcernRepository(uow.transaction as DatabaseTransaction)),
      inviteToGrievanceMeeting: async (context, input, uow) =>
        inviteToGrievanceMeeting(context, input, new PostgresGrievanceMeetingCompanionRepository(uow.transaction as DatabaseTransaction)),
      requestGrievanceMeetingCompanion: async (context, input, uow) =>
        requestGrievanceMeetingCompanion(context, input, new PostgresGrievanceMeetingCompanionRepository(uow.transaction as DatabaseTransaction)),
      respondToGrievanceMeetingCompanion: async (context, input, uow) =>
        respondToGrievanceMeetingCompanion(context, input, new PostgresGrievanceMeetingCompanionRepository(uow.transaction as DatabaseTransaction)),
      getGrievanceMeetingCompanion: async (context, input, uow) =>
        getGrievanceMeetingCompanion(context, input, new PostgresGrievanceMeetingCompanionRepository(uow.transaction as DatabaseTransaction)),
      getAlternateConcernContact: async (context, _input, uow) =>
        getAlternateConcernContact(context, new PostgresAccessibleConcernRepository(uow.transaction as DatabaseTransaction)),
      submitAccessibleConcern: async (context, input, uow) =>
        submitAccessibleConcern(context, input, new PostgresAccessibleConcernRepository(uow.transaction as DatabaseTransaction)),
      listAccessibleConcernsForTriage: async (context, _input, uow) =>
        listAccessibleConcernsForTriage(context, new PostgresAccessibleConcernRepository(uow.transaction as DatabaseTransaction)),
      submitEmployeeGrievanceAppeal: async (context, input, uow) =>
        submitEmployeeGrievanceAppeal(context, input, new PostgresEmployeeGrievanceRepository(uow.transaction as DatabaseTransaction)),
      assignEmployeeGrievanceAppeal: async (context, input, uow) =>
        assignEmployeeGrievanceAppeal(context, input, new PostgresEmployeeGrievanceRepository(uow.transaction as DatabaseTransaction)),
      getEmployeeGrievanceAppealForReview: async (context, input, uow) =>
        getEmployeeGrievanceAppealForReview(context, input, new PostgresEmployeeGrievanceRepository(uow.transaction as DatabaseTransaction)),
      recordEmployeeGrievanceOutcome: async (context, input, uow) =>
        recordEmployeeGrievanceOutcome(context, input, new PostgresEmployeeGrievanceRepository(uow.transaction as DatabaseTransaction)),
      publishEmployeeGrievanceOutcome: async (context, input, uow) =>
        publishEmployeeGrievanceOutcome(context, input, new PostgresEmployeeGrievanceRepository(uow.transaction as DatabaseTransaction)),
      getOwnEmployeeGrievanceOutcome: async (context, input, uow) =>
        getOwnEmployeeGrievanceOutcome(context, input, new PostgresEmployeeGrievanceRepository(uow.transaction as DatabaseTransaction)),
      designateLocalWorkReviewOwner: async (context, input, uow) =>
        designateLocalWorkReviewOwner(context, input, new PostgresCrossBorderWorkReviewRepository(uow.transaction as DatabaseTransaction)),
      recordCrossBorderWorkApproval: async (context, input, uow) =>
        recordCrossBorderWorkApproval(context, input, new PostgresCrossBorderWorkReviewRepository(uow.transaction as DatabaseTransaction)),
      reassessCrossBorderWork: async (context, input, uow) =>
        reassessCrossBorderWork(context, input, new PostgresCrossBorderWorkReviewRepository(uow.transaction as DatabaseTransaction)),
      updateLocalWorkReviewHandoff: async (context, input, uow) =>
        updateLocalWorkReviewHandoff(context, input, new PostgresCrossBorderWorkReviewRepository(uow.transaction as DatabaseTransaction)),
      listOverdueLocalWorkReviews: async (context, _input, uow) =>
        listOverdueLocalWorkReviews(context, new PostgresCrossBorderWorkReviewRepository(uow.transaction as DatabaseTransaction)),
      recordWorkerMobilityArrangement: async (context, input, uow) =>
        recordWorkerMobilityArrangement(context, input, new PostgresCrossBorderWorkReviewRepository(uow.transaction as DatabaseTransaction)),
      requestWorkerMobilityFollowup: async (context, input, uow) =>
        requestWorkerMobilityFollowup(context, input, new PostgresCrossBorderWorkReviewRepository(uow.transaction as DatabaseTransaction)),
      listWorkerMobilityFollowups: async (context, _input, uow) =>
        listWorkerMobilityFollowups(context, new PostgresCrossBorderWorkReviewRepository(uow.transaction as DatabaseTransaction)),
      correctWorkerMobilityRequest: async (context, input, uow) =>
        correctWorkerMobilityRequest(context, input, new PostgresCrossBorderWorkReviewRepository(uow.transaction as DatabaseTransaction)),
      submitWorkerMobilityRequest: async (context, input, uow) =>
        submitWorkerMobilityRequest(context, input, new PostgresCrossBorderWorkReviewRepository(uow.transaction as DatabaseTransaction)),
      getOwnWorkerMobilityRequest: async (context, input, uow) =>
        getOwnWorkerMobilityRequest(context, input, new PostgresCrossBorderWorkReviewRepository(uow.transaction as DatabaseTransaction)),
      recordCrossBorderWorkProposal: async (context, input, uow) =>
        recordCrossBorderWorkProposal(context, input, new PostgresCrossBorderWorkReviewRepository(uow.transaction as DatabaseTransaction)),
      getCrossBorderWorkReview: async (context, input, uow) =>
        getCrossBorderWorkReview(context, input, new PostgresCrossBorderWorkReviewRepository(uow.transaction as DatabaseTransaction)),
      submitEmployeeGrievance: async (context, input, uow) =>
        submitEmployeeGrievance(context, input, new PostgresEmployeeGrievanceRepository(uow.transaction as DatabaseTransaction)),
      getEmployeeGrievanceForAssessment: async (context, input, uow) =>
        getEmployeeGrievanceForAssessment(context, input, new PostgresEmployeeGrievanceRepository(uow.transaction as DatabaseTransaction)),
      submitEmployeeManagerConcern: async (context, input, uow) => {
        const transaction = uow.transaction as DatabaseTransaction;
        const concerns = new PostgresEmployeeManagerConcernRepository(transaction);
        const employees = new PostgresEmployeeProfileRepository(transaction);
        return submitEmployeeManagerConcern(context, input, concerns, () =>
          employees.getOwn(context.organizationId, context.principal.id, context.now));
      },
      designateUrgentSafetyResponder: async (context, input, uow) =>
        designateUrgentSafetyResponder(context, input, new PostgresUrgentSafetyRepository(uow.transaction as DatabaseTransaction)),
      escalateEmployeeConcernRisk: async (context, input, uow) =>
        escalateEmployeeConcernRisk(context, input, new PostgresUrgentSafetyRepository(uow.transaction as DatabaseTransaction)),
      escalateUrgentSafetyConcern: async (context, input, uow) =>
        escalateUrgentSafetyConcern(context, input, new PostgresUrgentSafetyRepository(uow.transaction as DatabaseTransaction)),
      listUrgentSafetyAlerts: async (context, _input, uow) =>
        listUrgentSafetyAlerts(context, new PostgresUrgentSafetyRepository(uow.transaction as DatabaseTransaction)),
      discloseEmployeeConcernConflict: async (context, input, uow) =>
        discloseEmployeeConcernConflict(context, input, new PostgresEmployeeManagerConcernRepository(uow.transaction as DatabaseTransaction)),
      listEmployeeConcernConflictReferrals: async (context, _input, uow) =>
        listEmployeeConcernConflictReferrals(context, new PostgresEmployeeManagerConcernRepository(uow.transaction as DatabaseTransaction)),
      reassignEmployeeConcern: async (context, input, uow) =>
        reassignEmployeeConcern(context, input, new PostgresEmployeeManagerConcernRepository(uow.transaction as DatabaseTransaction)),
      preserveEmployeeConcernForCharge: async (context, input, uow) =>
        preserveEmployeeConcernForCharge(context, input, new PostgresEmployeeManagerConcernRepository(uow.transaction as DatabaseTransaction)),
      recordEmployeeConcernChargeDisposition: async (context, input, uow) =>
        recordEmployeeConcernChargeDisposition(context, input, new PostgresEmployeeManagerConcernRepository(uow.transaction as DatabaseTransaction)),
      publishEmployeeConcernInvestigationUpdate: async (context, input, uow) =>
        publishEmployeeConcernInvestigationUpdate(context, input, new PostgresEmployeeManagerConcernRepository(uow.transaction as DatabaseTransaction)),
      recordEmployeeConcernAssessment: async (context, input, uow) =>
        recordEmployeeConcernAssessment(context, input, new PostgresEmployeeManagerConcernRepository(uow.transaction as DatabaseTransaction)),
      acknowledgeEmployeeManagerConcern: async (context, input, uow) =>
        acknowledgeEmployeeManagerConcern(context, input, new PostgresEmployeeManagerConcernRepository(uow.transaction as DatabaseTransaction)),
      sendEmployeeConcernConfidentialityNotice: async (context, input, uow) =>
        sendEmployeeConcernConfidentialityNotice(context, input, new PostgresEmployeeManagerConcernRepository(uow.transaction as DatabaseTransaction)),
      getOwnEmployeeConcernConfidentialityNotice: async (context, input, uow) =>
        getOwnEmployeeConcernConfidentialityNotice(context, input, new PostgresEmployeeManagerConcernRepository(uow.transaction as DatabaseTransaction)),
      routeEmployeeManagerConcern: async (context, input, uow) =>
        routeEmployeeManagerConcern(context, input, new PostgresEmployeeManagerConcernRepository(uow.transaction as DatabaseTransaction)),
      reportPossibleRetaliation: async (context, input, uow) =>
        reportPossibleRetaliation(context, input, new PostgresEmployeeManagerConcernRepository(uow.transaction as DatabaseTransaction)),
      listRetaliationReportsForAssessment: async (context, input, uow) =>
        listRetaliationReportsForAssessment(context, input, new PostgresEmployeeManagerConcernRepository(uow.transaction as DatabaseTransaction)),
      getEmployeeManagerConcernEvidence: async (context, input, uow) =>
        getEmployeeManagerConcernEvidence(context, input, new PostgresEmployeeManagerConcernRepository(uow.transaction as DatabaseTransaction)),
      addEmployeeManagerConcernEvidence: async (context, input, uow) =>
        addEmployeeManagerConcernEvidence(context, input, new PostgresEmployeeManagerConcernRepository(uow.transaction as DatabaseTransaction)),
      getOwnEmployeeManagerConcern: async (context, input, uow) =>
        getOwnEmployeeManagerConcern(context, input, new PostgresEmployeeManagerConcernRepository(uow.transaction as DatabaseTransaction)),
      getEmployeeManagerConcernForTriage: async (context, input, uow) =>
        getEmployeeManagerConcernForTriage(context, input, new PostgresEmployeeManagerConcernRepository(uow.transaction as DatabaseTransaction)),
      reviewEmployeeWrittenParticulars: async (context, input, uow) =>
        reviewEmployeeWrittenParticulars(context, input, new PostgresEmployeeAgreementDraftRepository(uow.transaction as DatabaseTransaction)),
      reviewEmployeeAgreementLocation: async (context, input, uow) => {
        const transaction = uow.transaction as DatabaseTransaction;
        const drafts = new PostgresEmployeeAgreementDraftRepository(transaction);
        const employees = new PostgresEmployeeProfileRepository(transaction);
        return reviewEmployeeAgreementLocation(context, input, drafts, async employeeProfileId =>
          (await employees.get(context.organizationId, employeeProfileId, context.now))?.workLocation);
      },
      reportEmployeeAgreementSignatureFailure: async (context, input, uow) =>
        reportEmployeeAgreementSignatureFailure(context, input, new PostgresEmployeeAgreementSignatureRepository(uow.transaction as DatabaseTransaction)),
      getOwnEmployeeAgreementSignatureFailure: async (context, input, uow) =>
        getOwnEmployeeAgreementSignatureFailure(context, input, new PostgresEmployeeAgreementSignatureRepository(uow.transaction as DatabaseTransaction)),
      declineEmployeeAgreement: async (context, input, uow) =>
        declineEmployeeAgreement(context, input, new PostgresEmployeeAgreementSignatureRepository(uow.transaction as DatabaseTransaction)),
      getOwnEmployeeAgreementDecline: async (context, input, uow) =>
        getOwnEmployeeAgreementDecline(context, input, new PostgresEmployeeAgreementSignatureRepository(uow.transaction as DatabaseTransaction)),
      signEmployeeAgreement: async (context, input, uow) =>
        signEmployeeAgreement(context, input, new PostgresEmployeeAgreementSignatureRepository(uow.transaction as DatabaseTransaction)),
      getOwnEmployeeAgreementSignature: async (context, input, uow) =>
        getOwnEmployeeAgreementSignature(context, input, new PostgresEmployeeAgreementSignatureRepository(uow.transaction as DatabaseTransaction)),
      sendApprovedEmployeeAgreement: async (context, input, uow) =>
        sendApprovedEmployeeAgreement(context, input, new PostgresEmployeeAgreementDraftRepository(uow.transaction as DatabaseTransaction), uow.approvalGate),
      publishEmployeeAgreementTerms: async (context, input, uow) =>
        publishEmployeeAgreementTerms(context, input, new PostgresEmployeeAgreementDraftRepository(uow.transaction as DatabaseTransaction), uow.approvalGate),
      getOwnEmployeeAgreementTerms: async (context, input, uow) =>
        getOwnEmployeeAgreementTerms(context, input, new PostgresEmployeeAgreementDraftRepository(uow.transaction as DatabaseTransaction)),
      recordEmployeeAgreementDraft: async (context, input, uow) =>
        recordEmployeeAgreementDraft(context, input, new PostgresEmployeeAgreementDraftRepository(uow.transaction as DatabaseTransaction)),
      getEmployeeAgreementDraft: async (context, input, uow) =>
        getEmployeeAgreementDraft(context, input, new PostgresEmployeeAgreementDraftRepository(uow.transaction as DatabaseTransaction)),
      recordEmployeeAgreementProgress: async (context, input, uow) =>
        recordEmployeeAgreementProgress(context, input, new PostgresEmployeeAgreementProgressRepository(uow.transaction as DatabaseTransaction)),
      getEmployeeAgreementProgress: async (context, input, uow) =>
        getEmployeeAgreementProgress(context, input, new PostgresEmployeeAgreementProgressRepository(uow.transaction as DatabaseTransaction)),
      reviewHealthContinuation: async (context, input, uow) => {
        const repository = new PostgresBenefitEligibilityReviewRepository(uow.transaction as DatabaseTransaction);
        return reviewHealthContinuation(context, input, (ctx, target) => repository.findHealthContinuationEvent(ctx, target));
      },
      recordBenefitEligibilityReview: async (context, input, uow) =>
        recordBenefitEligibilityReview(context, input, new PostgresBenefitEligibilityReviewRepository(uow.transaction as DatabaseTransaction)),
      issueEmployeeEnrollmentDeadlineNotice: async (context, input, uow) =>
        issueEmployeeEnrollmentDeadlineNotice(context, input, new PostgresEmployeeEnrollmentRepository(uow.transaction as DatabaseTransaction)),
      getOwnEmployeeEnrollmentDeadlineNotice: async (context, input, uow) =>
        getOwnEmployeeEnrollmentDeadlineNotice(context, input, new PostgresEmployeeEnrollmentRepository(uow.transaction as DatabaseTransaction)),
      decideBenefitElectionDispute: async (context, input, uow) =>
        decideBenefitElectionDispute(context, input, new PostgresBenefitElectionDisputeRepository(uow.transaction as DatabaseTransaction)),
      getBenefitElectionDispute: async (context, input, uow) =>
        getBenefitElectionDispute(context, input, new PostgresBenefitElectionDisputeRepository(uow.transaction as DatabaseTransaction)),
      submitBenefitElectionDispute: async (context, input, uow) =>
        submitBenefitElectionDispute(context, input, new PostgresBenefitElectionDisputeRepository(uow.transaction as DatabaseTransaction)),
      getOwnEmployeeEnrollment: async (context, input, uow) =>
        getOwnEmployeeEnrollment(context, input, new PostgresEmployeeEnrollmentRepository(uow.transaction as DatabaseTransaction)),
      publishEmployeeEnrollment: async (context, input, uow) =>
        publishEmployeeEnrollment(context, input, new PostgresEmployeeEnrollmentRepository(uow.transaction as DatabaseTransaction)),
      getOwnEmployeeProfile: async (context, _input, uow) =>
        getOwnProfile(context, new PostgresEmployeeProfileRepository(uow.transaction as DatabaseTransaction)),
      submitEmployeeProfileCorrectionRequest: async (context, input, uow) => {
        if (!isSubmitEmployeeProfileCorrectionRequestInput(input)) return err({ code: 'invalid_input' });
        const repository = new PostgresEmployeeProfileRepository(uow.transaction as DatabaseTransaction);
        return submitCorrectionRequest(context, input, repository, repository, uow.workflowApprovalRequest);
      },
      listPendingEmployeeProfileCorrectionRequests: async (context, input, uow) => {
        if (!isGetEmployeeProfileInput(input)) return err({ code: 'invalid_input' });
        return listPendingCorrectionRequests(
          context,
          input.profileId,
          new PostgresEmployeeProfileRepository(uow.transaction as DatabaseTransaction),
        );
      },
      decideEmployeeProfileCorrectionRequest: async (context, input, uow) => {
        if (!isDecideEmployeeProfileCorrectionRequestInput(input)) return err({ code: 'invalid_input' });
        return decideCorrectionRequest(
          context,
          input,
          new PostgresEmployeeProfileRepository(uow.transaction as DatabaseTransaction),
        );
      },
      applyWorkflowEmployeeProfileCorrectionDecision: async (context, input, uow) =>
        applyWorkflowCorrectionDecision(
          context,
          input,
          new PostgresEmployeeProfileRepository(uow.transaction as DatabaseTransaction),
        ),
      getOwnEmployeeProfileCorrectionRequest: async (context, input, uow) => {
        if (!isGetEmployeeProfileCorrectionRequestInput(input)) return err({ code: 'invalid_input' });
        const repository = new PostgresEmployeeProfileRepository(uow.transaction as DatabaseTransaction);
        return getOwnCorrectionRequest(context, input.requestId, repository, repository);
      },
      reviewContractorProfile: async (context, input, uow) =>
        reviewContractorProfile(context, input, new PostgresContractorProfileRepository(uow.transaction as DatabaseTransaction)),
      getOwnContractorProfile: async (context, _input, uow) =>
        getOwnContractorProfile(context, new PostgresContractorProfileRepository(uow.transaction as DatabaseTransaction)),
      linkContractorProfileAccount: async (context, input, uow) =>
        linkContractorProfileAccount(context, input, new PostgresContractorProfileRepository(uow.transaction as DatabaseTransaction)),
      submitContractorProfileCorrectionRequest: async (context, input, uow) =>
        submitContractorProfileCorrectionRequest(context, input, new PostgresContractorProfileRepository(uow.transaction as DatabaseTransaction)),
      getOwnContractorProfileCorrectionRequest: async (context, input, uow) =>
        getOwnContractorProfileCorrectionRequest(context, input, new PostgresContractorProfileRepository(uow.transaction as DatabaseTransaction)),
      listContractorProfileCorrectionRequests: async (context, input, uow) =>
        listContractorProfileCorrectionRequests(context, input, new PostgresContractorProfileRepository(uow.transaction as DatabaseTransaction)),
      createContractorProfile: async (context, input, uow) => {
        if (!isCreateContractorProfileInput(input)) return err({ code: 'invalid_input' });
        return createContractor(context, input, new PostgresContractorProfileRepository(uow.transaction as DatabaseTransaction));
      },
      listPendingContractorClassificationReviews: async (context, _input, uow) =>
        listPendingContractorReviews(context, new PostgresContractorProfileRepository(uow.transaction as DatabaseTransaction)),
    },
  };
}

function isEstablishOrganizationStructureInput(value: unknown): value is EstablishOrganizationStructureInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value) || !('organizationUnit' in value) || !('position' in value)) return false;
  const organizationUnit = value.organizationUnit;
  const position = value.position;
  if (typeof organizationUnit !== 'object' || organizationUnit === null || Array.isArray(organizationUnit) || !('name' in organizationUnit) || !('updateOwnerName' in organizationUnit)) return false;
  if (typeof position !== 'object' || position === null || Array.isArray(position) || !('name' in position) || !('updateOwnerName' in position)) return false;
  return typeof organizationUnit.name === 'string' && typeof organizationUnit.updateOwnerName === 'string'
    && typeof position.name === 'string' && typeof position.updateOwnerName === 'string';
}
function isCreateEmployeeProfileInput(value: unknown): value is CreateEmployeeProfileInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const input = value as Record<string, unknown>;
  return typeof input.personId === 'string'
    && typeof input.role === 'string'
    && typeof input.managerId === 'string'
    && (input.workLocation === undefined || typeof input.workLocation === 'string')
    && typeof input.engagementCategory === 'string'
    && typeof input.occupation === 'string'
    && typeof input.jobTitle === 'string';
}

function isCreateContractorProfileInput(value: unknown): value is CreateContractorProfileInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const input = value as Record<string, unknown>;
  return typeof input.personId === 'string'
    && typeof input.workDetails === 'string'
    && typeof input.occupation === 'string';
}

function isGetEmployeeProfileInput(value: unknown): value is GetEmployeeProfileInput {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    && 'profileId' in value && typeof value.profileId === 'string';
}

function isEmployeeProfileStatusChangeInput(value: unknown): value is EmployeeProfileStatusChangeInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const candidate = value as Record<string, unknown>;
  return typeof candidate.profileId === 'string'
    && candidate.profileId.trim().length > 0
    && candidate.status === 'ended'
    && typeof candidate.effectiveDate === 'string'
    && (candidate.decisionDate === undefined || typeof candidate.decisionDate === 'string');
}

function isUpdateEmployeeProfileAssignmentInput(value: unknown): value is UpdateEmployeeProfileAssignmentInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const input = value as Record<string, unknown>;
  return typeof input.profileId === 'string'
    && typeof input.managerId === 'string'
    && typeof input.workLocation === 'string';
}

function isCorrectEmployeeProfileInput(value: unknown): value is CorrectEmployeeProfileInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const input = value as Record<string, unknown>;
  return typeof input.profileId === 'string'
    && typeof input.decisionDate === 'string'
    && isDateOnly(input.decisionDate)
    && isCreateEmployeeProfileInput(input.correctedProfile);
}

function isSubmitEmployeeProfileCorrectionRequestInput(
  value: unknown,
): value is SubmitEmployeeProfileCorrectionRequestInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const input = value as Record<string, unknown>;
  return isEmployeeProfileCorrectionField(input.field) && typeof input.proposedValue === 'string';
}

function isEmployeeProfileCorrectionField(value: unknown): value is EmployeeProfileCorrectionField {
  return value === 'role'
    || value === 'workLocation'
    || value === 'engagementCategory'
    || value === 'occupation'
    || value === 'jobTitle';
}
function isDecideEmployeeProfileCorrectionRequestInput(
  value: unknown,
): value is DecideEmployeeProfileCorrectionRequestInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const input = value as Record<string, unknown>;
  return typeof input.requestId === 'string'
    && input.requestId.trim().length > 0
    && (input.outcome === 'corrected' || input.outcome === 'declined')
    && typeof input.reason === 'string'
    && input.reason.trim().length > 0;
}

function isGetEmployeeProfileCorrectionRequestInput(value: unknown): value is { readonly requestId: string } {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    && 'requestId' in value && typeof value.requestId === 'string' && value.requestId.trim().length > 0;
}
function isEmployeeRetentionReviewInput(value: unknown): value is EmployeeRetentionReviewInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const input = value as Record<string, unknown>;
  return typeof input.profileId === 'string'
    && typeof input.reviewDate === 'string'
    && isDateOnly(input.reviewDate)
    && typeof input.retentionBasis === 'string'
    && input.retentionBasis.trim().length > 0
    && typeof input.reviewOutcome === 'string'
    && input.reviewOutcome.trim().length > 0;
}
function isSubmitEmployeeProfileConflictInput(value: unknown): value is SubmitEmployeeProfileConflictInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const input = value as Record<string, unknown>;
  return typeof input.profileId === 'string'
    && isEmployeeProfileConflictValues(input.existingValues)
    && typeof input.existingSource === 'string'
    && input.existingSource.trim().length > 0
    && isEmployeeProfileConflictValues(input.proposedValues)
    && typeof input.proposedSource === 'string'
    && input.proposedSource.trim().length > 0;
}

function isEmployeeProfileConflictValues(value: unknown): value is EmployeeProfileConflictValues {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const values = value as Record<string, unknown>;
  return typeof values.managerId === 'string' && typeof values.workLocation === 'string';
}

function isGetEmployeeProfileConflictInput(value: unknown): value is { readonly conflictId: string } {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    && 'conflictId' in value && typeof value.conflictId === 'string';
}
function isScheduleFutureEmployeeAssignmentInput(value: unknown): value is ScheduleFutureEmployeeAssignmentInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const input = value as Record<string, unknown>;
  return typeof input.profileId === 'string'
    && typeof input.effectiveDate === 'string'
    && isDateOnly(input.effectiveDate)
    && typeof input.managerId === 'string'
    && typeof input.workLocation === 'string'
    && input.workLocation.trim().length > 0;
}

function isDateOnly(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}
