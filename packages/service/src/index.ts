import {
  APPLY_PROJECT_PLAN_WORKFLOW_DECISION, PROJECT_BUDGET_EXCEPTION_ACTION, PROJECT_PLAN_APPROVAL_ACTION,
  PROJECT_RISK_DISPOSITION_ACTION, PROJECT_SCOPE_CHANGE_REVIEW_ACTION, applyProjectPlanDecisionInTransaction,
  createProjectsModule, type AssignProjectAssetInput, type ProjectAsset, type RegisterProjectAssetInput,
  type AcceptProjectDeliverableInput, type BudgetExceptionReview, type CloseProjectInput,
  type ProjectCloseoutReview, type ProjectMilestoneInput, type ProjectMilestoneReview, type ProjectPlan,
  type ProjectPlanDecisionInput, type ProjectRiskReview, type ProjectScopeChange, type ProposeScopeChangeInput,
  type RecordMilestoneProgressInput, type RecordProjectRiskInput, type RequestBudgetExceptionInput, type SubmitProjectPlanInput,
  type AssignProjectTaskInput, type ConfirmProjectMemberCapacityInput, type ProjectPlanTaskAssignment, type ProjectTask,
  type ReportProjectTaskDelayInput, type ProjectTaskForecastReview, type RecordProjectTaskInput,
  type AcknowledgeProjectTaskForecastInput,
} from '@wyatt/projects';
import { createCommerceModule, type AppliedCustomerOrderChange, type CheckOrderAvailabilityInput, type ConfirmCustomerOrderInput, type ConfirmedCustomerOrder, type ConfirmedOrderForFulfillment, type CustomerOrder, type CustomerOrderChangeReceipt, type CustomerOrderChangeReview, type FailedDeliveryAttempt, type FailedDeliveryAttemptInput, type OrderAvailability, type OrderCapacityReview, type PublishOrderOfferInput, type ReportOrderCapacityConstraintInput, type RequestCustomerOrderChangeInput } from '@wyatt/commerce';
import type { ApproveOfferingRevisionInput, OfferingDescriptionVersions } from '@wyatt/commerce';
import type { CollectOfferingReviewEvidenceInput, OfferingReview, RecordOfferingReviewDecisionInput } from '@wyatt/commerce';
import type {
  AssignDeliverySupportOwnerInput, ConfigureDeliverySupportRetentionInput, DeliverySupportEscalation, DeliverySupportEscalationReceipt, DeliverySupportReceipt,
  DeliverySupportRequest, DeliverySupportResolution, DeliverySupportStatus, RecordDeliverySupportResolutionInput, RecordDeliverySupportResponseCommitmentInput, SubmitDeliverySupportRequestInput,
} from '@wyatt/commerce';
import type { AnalyticsRetentionDecisionInput, AnalyticsRetentionReview, AnalyticsRetentionRule } from '@wyatt/workforce';
import type {
  RequestWorkforceReportAccessInput, WorkforceReportAccessDecision, WorkforceReportAccessRequestId, WorkforceReportAssignmentDetail,
} from '@wyatt/workforce';
import type { TeamPlanningReport } from '@wyatt/workforce';
import type { AggregateTrendPresentation, PresentAggregateTrendInput, RecordAggregateActionReviewInput, SolelyAutomatedAssessmentInput } from '@wyatt/workforce';
import type { PrepareWorkforceReportExportInput, WorkforceReportExport } from '@wyatt/workforce';
import type { PrepareTurnoverDefinitionDisputeInput, TurnoverDefinitionDispute } from '@wyatt/workforce';
import type { OccupationSourceDisputeReview, OccupationStaffingReport } from '@wyatt/workforce';
import type { PrepareWorkforceTableForSharingInput, WorkforceTableSharingDraft } from '@wyatt/workforce';
import type { PrepareStaffingReportInput, StaffingReport } from '@wyatt/workforce';
import type { ReportUsWageStatementIssueInput, ReviewUsWageStatementIssueInput, UsWageStatementIssue } from '@wyatt/finance';
import type { PrepareUsWageStatementDeliveryInput, SetUsWageStatementConsentInput, FurnishUsWageStatementInput, UsWageStatementDelivery } from '@wyatt/finance';
import type { EmployeePayStatement, PublishEmployeePayStatementInput } from '@wyatt/finance';
import type { ReviewUsContractorReportingInput, UsContractorReportingReview } from '@wyatt/finance';
import type { ContractorInvoiceReview } from '@wyatt/finance';
import type { ConfirmUsWageStatementCorrectionInput, RecordUsWageStatementCorrectionFilingInput, UsWageStatementCorrectionId, UsWageStatementCorrection } from '@wyatt/finance';
import type { ReviewUsWageReportingInput, UsWageReportingReview } from '@wyatt/finance';
import type { CustomerBillingDisputeInput, CustomerBillingDisputeReceipt, CustomerBillingDisputeReview, IssuedCustomerInvoiceInput } from '@wyatt/finance';
import type { BillingCompletion, RecordBillingCompletionInput } from '@wyatt/finance';
import type { PayrollPaymentStatus, RecordPayrollPaymentObservationInput } from '@wyatt/finance';
import type { DecidePayrollResultInput, PayrollResultReview, RecordPayrollResultReviewInput } from '@wyatt/finance';
import type { PayrollInputReview, ReviewPayrollInputsInput } from '@wyatt/finance';
import type { OnboardingTaskBlocker, ReportOnboardingTaskBlockerInput, RespondToOnboardingTaskBlockerInput } from '@wyatt/onboarding';
import type { AssignedEmployeeStartChangeReport, EmployeeStartChangeReport, ReportEmployeeStartChangeInput } from '@wyatt/onboarding';
import type { EmployeeI9SectionOneReceipt, SubmitEmployeeI9SectionOneInput } from '@wyatt/onboarding';
import type { EmployeePayrollInformationStatus, RequestEmployeePayrollInformationInput, SubmitEmployeePayrollInformationInput } from '@wyatt/onboarding';
import type { AssignedEmployeeEvidence, EmployeeEvidenceReview, RequestEmployeeEvidenceInput, ReviewEmployeeEvidenceInput, SubmitEmployeeEvidenceInput } from '@wyatt/onboarding';
import type { RecordContractorStartChangeInput, ReportContractorStartChangeInput, ContractorStartChangeFollowup } from '@wyatt/onboarding';
import type { ContractorCommercialTermsSubject, ContractorCommercialTermsReadiness, RecordContractorCommercialTermsInput } from '@wyatt/finance';
import { randomUUID } from 'node:crypto';
import type { ExecutionContext, OrganizationId, Principal, Result } from '@wyatt/kernel';
import { type ContractorEngagementAccessReview, type SubmitContractorEngagementAccessReviewInput, type ApproveContractorEngagementScopeInput, type ContractorEngagementAccessRequest, type RequestContractorEngagementAccessInput, CONTRACTOR_MEMBERSHIP_GRANT_PERMISSION, createAccessModule, type ReceiveWorkplaceDeviceInput, type WorkplaceDeviceReturnStatus, type WorkplaceDeviceInventory, type RegisterWorkplaceDeviceInput, type AssessWorkplaceDeviceIncidentInput, type WorkplaceDeviceIncident, type WorkplaceDeviceIncidentStatus, type CreateSharedAccountGroupInput, type RemoveSharedAccountGroupMemberInput, type SharedAccountGroupCreated, type SharedAccountGroupDeparture, type SoftwareAccessSeparationReview, type RecordWorkerAccessSeparationInput, type ProcessWorkerAccessSeparationInput, type WorkerAccessRemoval, type WorkerAccessRemovalInventory, type RecordApprovedMoverAccessChangeInput, type MoverAccessReconciliation, type RequestOwnMoverAccessInput, type CurrentRoleAccessDecision, type ReviewJoinerProvisioningFailureInput, type AuthorizeJoinerStartInput, type RequestJoinerAccessInput, type JoinerAccessRequest } from '@wyatt/access';
import type { ContractorMembership, RecordContractorMembershipFromInvitationInput, WorkspaceRoleAssignment, WorkspaceRoleId } from '@wyatt/access/contracts';
import { withOrganization, type Database, type DatabaseTransaction } from '@wyatt/db';
import { createOrganizationModule } from '@wyatt/organization';
import type { ConfigureContractorInvitationExpiryInput, ContractorInvitationExpiry, CreateWorkspaceInput, Workspace } from '@wyatt/organization/contracts';
import { createOnboardingModule, type EmployeeOnboardingInstructions, type ConfigureOnboardingTriggerInput, type OnboardingTriggerOversight, type OnboardingTriggerConditionInput, type SuspendOnboardingTriggerInput, type EvaluateOnboardingTriggerInput, type OnboardingTriggerMatch, type ConfigureStartDateReminderInput, type StartDateReminderDraft, type EmployeeOnboardingStatusReport, type EmployeeOnboardingReminder, type SendEmployeeOnboardingReminderInput, type RecordEmployeeOnboardingProgressInput, type EmployeeOnboardingProgress, type EmployeeOnboardingFulfillment, type SubmitEmployeeOnboardingFulfillmentInput, type ApproveEmployeeOnboardingStartChangeInput, type EmployeeOnboardingStartChange, type PrepareEmployeeOnboardingInput } from '@wyatt/onboarding';
import type { ContractorOnboardingPreparation, ContractingBusinessIdentity, IssueContractorInvitationInput, ContractorInvitation, ContractorInvitationRedemption, RecordContractingBusinessIdentityInput, WorkspaceAdministratorReader, ContractorInvitationExpiryReader, WorkspaceProfileReader, EmployeeI9ReviewStatus, GetEmployeeI9ReviewInput, RecordEmployeeI9ReviewInput, RecordEmployeeI9ReviewOutput, ContractorOnboarding, OwnContractorOnboardingSummary, StartContractorOnboardingInput, AssignContractorDocumentReviewInput, ContractorDocumentReview } from '@wyatt/onboarding';
import { createRecruitingModule, RECRUITING_RECORD_PURGE_PERMISSION, RECRUITING_RETENTION_PURGE_JOB_NAME } from '@wyatt/recruiting';
import type { AccommodationAssignment, AccommodationAssignmentInput, AccommodationRequest, AccommodationRequestInput, ApprovedRequisitionInput, AssessmentDecision, AssessmentDecisionInput, CandidateApplication, CandidateApplicationWithdrawal, CandidateOffer, CreateOfferTermsInput, GetOfferResponseStatusInput, OfferResponseStatus, OfferTerms, PublicationInput, PublishedVacancy, RecordSelectionDecisionInput, Requisition, RequisitionRequest, RequisitionRequestInput, RespondToOfferInput, ReviewCandidateOfferInput, SelectionDecision, SendOfferInput, ShortlistDecision, ShortlistDecisionInput, SubmitCandidateApplicationInput, WithdrawCandidateApplicationInput, RecruitingLegalHold, RecruitingRecordPurgeResult, RecruitingRecordType } from '@wyatt/recruiting';
import { createApprovalRequestForSubject, createWorkflowModule, getApprovalGate } from '@wyatt/workflow';
import type { ContractorAgreementApprovalPolicy, ResolveRoutinePolicyQuestionInput, RoutinePolicyQuestionTriage } from '@wyatt/workflow';
import type { AuthorizeRecordTransferInput, OutstandingRecordTransfer, RecordTransferBlock, RecordTransferGroupEntry, RecordTransferGroupInput, RecordTransferException, RecordTransferPriorOutcome, RecordTransferMonitoringEntry, RecordTransferMismatch, RecordTransferMismatchInput, ReportRecordTransferMismatchInput, ResolveRecordTransferMismatchInput, ReceivedRecordTransfer, RecordTransferResult, SendApprovedRecordInput, BusinessRequestReceipt, ManageRestrictedBusinessReviewInput, RestrictedBusinessReview, RecordRestrictedBusinessRequestInformationInput, RequestBusinessInformationInput, SupplyBusinessInformationInput, ConfigureBusinessRequestRouteInput, SubmitBusinessRequestInput, ApprovalGateInput, ApprovalGateResult, ApprovalRequestSummary, ApprovalGroup, ApprovalPolicy, ConfigureApprovalGroupInput, ConfigureApprovalPolicyInput, DecideApprovalRequestInput, PolicyApprovalAssignment, RequestApprovalInput } from '@wyatt/workflow';
import { createProcurementModule } from '@wyatt/procurement';
import type {
  BusinessNeedRequest,
  AssignedBusinessNeedRequest,
  AssignBusinessNeedRequestInput,
  DeliveredGoodsInvoice,
  SubmitDeliveredGoodsInvoiceInput,
  AssignOrderToSupplierInput,
  ConfirmSupplierOrderInput,
  ReportSupplierOrderDelayInput,
  SupplierOrder,
  RecordSupplierEvidenceInput,
  SupplierEvidenceReview,
  RecordSupplierDeliveryFailureInput,
  SupplierDeliveryFailure,
  EscalateSupplierRiskFindingInput,
  SupplierRiskFinding,
  RecordSupplierEvaluationInput,
  SupplierEvaluation,
  GoodsReceipt,
  ClearReceivingSafetyHoldInput,
  PlaceReceivingSafetyHoldInput,
  ReceivingSafetyHold,
  ReceivingSafetyHoldKey,
  ReportStockCountDiscrepancyInput,
  StockCountDiscrepancy,
  ReceivingOrderStatus,
  RecordGoodsReceiptInput,
  RegisterReceivingOrderInput,
  ReviewSupplierInvoiceInput,
  SupplierInvoiceReview,
  PurchaseRequestApproval,
  ConfigurePurchaseApprovalLimitInput,
  RejectedPurchaseRequest,
  ReturnedPurchaseRequest,
  ReturnPurchaseRequestInput,
  ProposedSupplier,
  ProposeSupplierInput,
  SubmitBusinessNeedRequestInput,
} from '@wyatt/procurement';
import { createFinanceModule } from '@wyatt/finance';
import type {
  CorrectReturnedExpenseClaimInput,
  AccountingEntryHistory,
  RecordWorkAssetAcquisitionInput,
  WorkAssetAcquisition,
  FinancialReport,
  PrepareFinancialReportInput,
  RecordAccountingCorrectionInput,
  RecordPostedAccountingEntryInput,
  ApproveSupplierInvoiceInput,
  PaymentReconciliationResult,
  PaymentReconciliationSources,
  RecordSupplierInvoiceAccountingInput,
  SupplierInvoiceAccounting,
  ContractorInvoice,
  CorrectContractorInvoiceInput,
  ReturnContractorInvoiceInput,
  RecordContractorInvoicePaymentRejectionInput,
  RecordReimbursementPaymentRejectionInput,
  ReimbursementPaymentRejection,
  SubmitContractorInvoiceInput,
  ExpenseClaim,
  DecideExpenseClaimWorkflowInput,
  ExpenseClaimDetails,
  GetOwnExpenseClaimInput,
  OwnExpenseClaimDetails,
  ReturnExpenseClaimInput,
  SubmitExpenseClaimInput,
} from '@wyatt/finance';
import { createTimekeepingModule } from '@wyatt/timekeeping';
import type {
  ContractorTimeRecordInput, ContractorTimeRecord, ReviewContractorTimeInput,
  ContractorTimeCorrection, DecideContractorTimeCorrectionInput, RegisterContractorTimeEngagementInput,
  RequestContractorTimeCorrectionInput, SubmitContractorTimeInput,
  ApproveWorkedShiftCorrectionInput,
  DeclineWorkedShiftCorrectionInput,
  DocumentTimeRecordExceptionInput,
  GetOwnWorkedShiftCorrectionInput,
  GetPendingWorkedShiftCorrectionInput,
  ConfigureWorkedShiftApprovalRouteInput,
  WorkedShiftApprovalRoute,
  OwnSchedule,
  PayrollTimeReconciliation,
  ReconcilePayrollTimeInput,
  WorkedShiftTimeReview,
  OwnHolidayCalendar,
  RecordPublicHolidayInput,
  SubmitTimeAwayRequestInput,
  DecideTimeAwayRequestInput,
  AssignTimeAwayRequestDecisionInput,
  AssignedTimeAwayRequest,
  TimeAwayRequest,
  OwnWorkedShiftCorrection,
  PublishScheduleInput,
  PublishedSchedule,
  RecordWorkedShiftInput,
  RequestWorkedShiftCorrectionInput,
  ReviewOwnScheduleInput,
  ReviewScheduleConflictsInput,
  ScheduleConflictReview,
  TimeRecordExceptionNote,
  WorkedShift,
  ReviewWorkedShiftInput,
  WorkedShiftReview,
} from '@wyatt/timekeeping';
import type { CriticalSuccessionRole, SuccessionCoverage, SuccessionEvidence, MissedObjectiveInput, MissedObjectiveOutcome, RecordMissedObjectiveInput, PerformanceHandoff, PerformanceHandoffInput, RecordPerformanceFeedbackInput } from '@wyatt/talent';
import { createTalentModule } from '@wyatt/talent';
import type {
  LearningAccessBarrierReport,
  LearningAssignmentStatus,
  QualificationEvidence,
  QualificationEvidenceStatus,
  RecordQualificationEvidenceInput,
  ReviewLearningAssignmentStatusInput,
  LearningCompletion,
  PerformanceObjective,
  PerformanceRecordCorrection,
  PerformanceReviewResponse,
  RecordOwnLearningCompletionInput,
  RecordOwnPerformanceObjectiveInput,
  RecordOwnPerformanceReviewResponseInput,
  RecordPerformanceRecordCorrectionInput,
  ReportOwnLearningAccessBarrierInput,
} from '@wyatt/talent';
import { APPLY_WORKFLOW_PROFILE_CORRECTION_PERMISSION, createWorkforceModule, isCurrentReportingManager } from '@wyatt/workforce';
import type {
  ApplyWorkflowEmployeeProfileCorrectionDecisionInput,
  CreateEmployeeProfileInput,
  EmployeeProfile,
  DecideEmployeeProfileCorrectionRequestInput,
  EmployeeProfileCorrectionDecision,
  EmployeeProfileCorrectionRequestOutcome,
  EmployeeProfileCorrectionRequestReview,
  EmployeeProfileCorrectionRequestSubmission,
  EmployeeProfileAccountLink,
  EmployeeSelfProfile,
  EmployeeEnrollment,
  BenefitElectionDispute,
  DecideBenefitElectionDisputeInput,
  SubmitBenefitElectionDisputeInput,
  EmployeeEnrollmentDeadlineNotice,
  IssueEmployeeEnrollmentDeadlineNoticeInput,
  BenefitEligibilityReview,
  BenefitEligibilityReviewTarget,
  EmployeeAgreementCorrection,
  ProposeEmployeeAgreementCorrectionInput,
  OwnContractorTerminationNotice,
  PublishContractorTerminationNoticeInput,
  AgreementTerminationProposal,
  ProposeAgreementTerminationInput,
  AgreementRetentionReview,
  ScheduleAgreementRetentionInput,
  CompareContractorAgreementAmendmentsInput,
  ContractorAgreementAmendmentComparison,
  ContractorAgreementAmendment,
  ProposeContractorAgreementAmendmentInput,
  ContractorAgreementDraft,
  OwnContractorAgreementTerms,
  ContractorAgreementStatus,
  RequestContractorDetailInput,
  SubmitOwnContractorDetailInput,
  ContractorDetailRequestStatus,
  ContractorDetailPurposeQuestion,
  ContractorEvidenceStatus,
  ContractorEvidenceCorrectionStatus,
  ReviewContractorEvidenceInput,
  RecordContractorAgreementDraftInput,
  AgreementDocument,
  RecordAgreementDocumentInput,
  AgreementRenewalReview,
  OwnContractorRenewalProposal,
  RecordAgreementTermInput,
  ReviewAgreementRenewalInput,
  DesignateEmployeeConcernContactInput,
  GrievanceMeetingCompanion,
  InviteToGrievanceMeetingInput,
  RequestGrievanceMeetingCompanionInput,
  RespondToGrievanceMeetingCompanionInput,
  AccessibleConcernForTriage,
  AlternateConcernContact,
  SubmitAccessibleConcernInput,
  SubmitEmployeeGrievanceAppealInput,
  AssignEmployeeGrievanceAppealInput,
  EmployeeGrievanceAppealForReview,
  WorkerMobilityFollowup,
  CorrectWorkerMobilityRequestInput,
  RecordWorkerMobilityArrangementInput,
  SubmitWorkerMobilityRequestInput,
  WorkerMobilityRequest,
  OverdueLocalWorkReview,
  UpdateLocalWorkReviewHandoffInput,
  ReassessCrossBorderWorkInput,
  RecordCrossBorderWorkApprovalInput,
  CrossBorderWorkProposalInput,
  CrossBorderWorkReview,
  DesignateLocalWorkReviewOwnerInput,
  EmployeeGrievanceOutcome,
  RecordEmployeeGrievanceOutcomeInput,
  EmployeeGrievanceForAssessment,
  SubmitEmployeeGrievanceInput,
  EscalateEmployeeConcernRiskInput,
  DesignateUrgentSafetyResponderInput,
  EscalateUrgentSafetyConcernInput,
  UrgentSafetyAlert,
  PreserveEmployeeConcernForChargeInput,
  RecordEmployeeConcernChargeDispositionInput,
  PublishEmployeeConcernInvestigationUpdateInput,
  RecordEmployeeConcernAssessmentInput,
  DiscloseEmployeeConcernConflictInput,
  EmployeeConcernConflictReferral,
  ReassignEmployeeConcernInput,
  EmployeeConcernConfidentialityNotice,
  RouteEmployeeManagerConcernInput,
  EmployeeRetaliationReport,
  ReportPossibleRetaliationInput,
  AddEmployeeManagerConcernEvidenceInput,
  EmployeeManagerConcernEvidence,
  EmployeeManagerConcernEvidenceReceipt,
  EmployeeManagerConcernForTriage,
  EmployeeManagerConcernReceipt,
  SubmitEmployeeManagerConcernInput,
  EmployeeWrittenParticularsReview,
  ReviewEmployeeWrittenParticularsInput,
  EmployeeAgreementLocationReview,
  EmployeeAgreementSignatureFailure,
  ReportEmployeeAgreementSignatureFailureInput,
  EmployeeAgreementDecline,
  EmployeeAgreementSignature,
  SignEmployeeAgreementInput,
  EmployeeAgreementSignatureRequest,
  SendApprovedEmployeeAgreementInput,
  OwnEmployeeAgreementAmendment,
  ProposeEmployeeAgreementAmendmentInput,
  OwnEmployeeAgreementTerms,
  EmployeeAgreementDraft,
  RecordEmployeeAgreementDraftInput,
  EmployeeAgreementProgress,
  RecordEmployeeAgreementProgressInput,
  ReviewHealthContinuationInput,
  HealthContinuationReview,
  RecordBenefitEligibilityReviewInput,
  ApplyBenefitDeductionInput,
  AuthorizeBenefitDeductionInput,
  BenefitDeductionResult,
  BenefitDeductionHold,
  BenefitDeductionReconciliation,
  ReconcileBenefitDeductionInput,
  RetirementDeferralChange,
  RecordRetirementDepositInput,
  RecordRetirementWithholdingInput,
  RetirementContribution,
  OpenRetirementContributionDiscrepancyInput,
  RetirementContributionCorrectionStatus,
  RetirementContributionDiscrepancy,
  RegisterRetirementDeferralTermsInput,
  SubmitRetirementDeferralChangeInput,
  DependentEligibilityEvidenceProgress,
  DependentEligibilityEvidenceCandidate,
  DependentEligibilityEvidenceStatus,
  ReviewDependentEligibilityEvidenceInput,
  SubmitDependentEligibilityEvidenceInput,
  EmployeeEnrollmentElection,
  EmployeeEnrollmentElectionCorrectionView,
  RequestEmployeeEnrollmentElectionCorrectionInput,
  EmployeeEnrollmentLifeEventReport,
  ReportEmployeeEnrollmentLifeEventInput,
  SubmitEmployeeEnrollmentElectionInput,
  PublishEmployeeEnrollmentInput,
  DecideEmployeeInformationRequestInput,
  EmployeeInformationRequest,
  PendingEmployeeInformationRequest,
  SubmitEmployeeInformationRequestInput,
  ContractorSelfProfile,
  ContractorProfileReview,
  ContractorProfileCorrectionRequest,
  SubmitContractorProfileCorrectionRequestInput,
  LinkContractorProfileAccountInput,
  EmployeeProfileStatusChange,
  EmployeeProfileStatusChangeInput,
  LinkEmployeeProfileAccountInput,
  SubmitEmployeeProfileCorrectionRequestInput,
} from '@wyatt/workforce';

import { sql } from 'drizzle-orm';
export interface UnitOfWork {
  readonly transaction: unknown;
  readonly context: ExecutionContext;
  readonly approvalGate?: (input: unknown) => Promise<unknown>;
  readonly workflowApprovalRequest?: (input: ApprovalGateInput) => Promise<void>;
  readonly outbox: (event: unknown) => Promise<void>;
}

export type Operation = (ctx: ExecutionContext, input: unknown, uow: UnitOfWork) => Promise<Result<unknown>>;

export interface ModuleDefinition {
  readonly operations: Readonly<Record<string, Operation>>;
  readonly bootstrapOperations?: Readonly<Record<string, Operation>>;
}

export interface WyattAdapters {
  readonly database: Database;
  readonly modules?: Readonly<Record<string, ModuleDefinition>>;
  readonly approvalGate?: (transaction: unknown, ctx: ExecutionContext, input: ApprovalGateInput) => Promise<ApprovalGateResult>;
  readonly workflowApprovalRequest?: (transaction: unknown, ctx: ExecutionContext, input: ApprovalGateInput) => Promise<void>;
  readonly outbox?: (transaction: unknown, ctx: ExecutionContext, event: unknown) => Promise<void>;
}

type PublicOperation<T = unknown, I = unknown> = (ctx: ExecutionContext, input: I) => Promise<Result<T>>;
type PublicBootstrapOperation<T = unknown, I = unknown> = (principal: Principal, input: I) => Promise<Result<T>>;
type OperationRegistry = Readonly<Record<string, Readonly<Record<string, PublicOperation>>>>;
type BootstrapRegistry = Readonly<Record<string, Readonly<Record<string, PublicBootstrapOperation>>>>;

export interface Wyatt {
  readonly modules: OperationRegistry;
  readonly bootstrap: BootstrapRegistry;
}

export interface WyattApplication extends Wyatt {
  readonly modules: Wyatt['modules'] & {
    readonly organization: Readonly<{
      getWorkspace: PublicOperation<Workspace>;
      configureContractorInvitationExpiry: PublicOperation<ContractorInvitationExpiry, ConfigureContractorInvitationExpiryInput>;
      getContractorInvitationExpiry: PublicOperation<ContractorInvitationExpiry>;
    }>;
    readonly onboarding: Readonly<{
      reportOwnOnboardingTaskBlocker: PublicOperation<OnboardingTaskBlocker, ReportOnboardingTaskBlockerInput>;
      getOwnOnboardingTaskBlocker: PublicOperation<OnboardingTaskBlocker, { reportId: string }>;
      listAssignedOnboardingTaskBlockers: PublicOperation<readonly OnboardingTaskBlocker[], Record<string, never>>;
      respondToOnboardingTaskBlocker: PublicOperation<true, RespondToOnboardingTaskBlockerInput>;
      reportOwnEmployeeStartChange: PublicOperation<EmployeeStartChangeReport, ReportEmployeeStartChangeInput>;
      getOwnEmployeeStartChangeReport: PublicOperation<EmployeeStartChangeReport, { reportId: string }>;
      listAssignedEmployeeStartChangeReports: PublicOperation<readonly AssignedEmployeeStartChangeReport[], Record<string, never>>;
      approveEmployeeOnboardingStartChange: PublicOperation<string, ApproveEmployeeOnboardingStartChangeInput>;
      recordEmployeeOnboardingStartChange: PublicOperation<EmployeeOnboardingStartChange, { readonly changeId: string }>;
      submitEmployeeOnboardingFulfillment: PublicOperation<string, SubmitEmployeeOnboardingFulfillmentInput>;
      getEmployeeOnboardingFulfillment: PublicOperation<EmployeeOnboardingFulfillment, { readonly requestId: string }>;
      completeOwnEmployeeOnboardingAction: PublicOperation<true, { readonly actionNumber: number }>;
      getOwnEmployeeOnboardingProgress: PublicOperation<EmployeeOnboardingProgress, Record<string, never>>;
      recordEmployeeOnboardingProgress: PublicOperation<true, RecordEmployeeOnboardingProgressInput>;
      getEmployeeOnboardingProgress: PublicOperation<EmployeeOnboardingProgress, { readonly employeePrincipalId: string }>;
      sendEmployeeOnboardingReminder: PublicOperation<EmployeeOnboardingReminder, SendEmployeeOnboardingReminderInput>;
      listOwnEmployeeOnboardingReminders: PublicOperation<readonly EmployeeOnboardingReminder[], Record<string, never>>;
      getEmployeeOnboardingStatusReport: PublicOperation<EmployeeOnboardingStatusReport, Record<string, never>>;
      configureStartDateReminder: PublicOperation<string, ConfigureStartDateReminderInput>;
      getStartDateReminderDraft: PublicOperation<StartDateReminderDraft, { readonly draftId: string }>;
      getOnboardingTriggerOversight: PublicOperation<OnboardingTriggerOversight, OnboardingTriggerConditionInput>;
      suspendOnboardingTriggerOversight: PublicOperation<OnboardingTriggerOversight, SuspendOnboardingTriggerInput>;
      restoreOnboardingTriggerOversight: PublicOperation<OnboardingTriggerOversight, OnboardingTriggerConditionInput>;
      configureOnboardingTrigger: PublicOperation<string, ConfigureOnboardingTriggerInput>;
      evaluateOnboardingTrigger: PublicOperation<OnboardingTriggerMatch, EvaluateOnboardingTriggerInput>;
      requestEmployeePayrollInformation: PublicOperation<true, RequestEmployeePayrollInformationInput>;
      submitOwnEmployeePayrollInformation: PublicOperation<Extract<EmployeePayrollInformationStatus, { status: 'received' }>, SubmitEmployeePayrollInformationInput>;
      getOwnEmployeePayrollInformationStatus: PublicOperation<EmployeePayrollInformationStatus, Record<string, never>>;
      submitOwnEmployeePayrollInformationChange: PublicOperation<Extract<EmployeePayrollInformationStatus, { status: 'received' }>, SubmitEmployeePayrollInformationInput>;
      getOwnEmployeePayrollInformationChangeReceipt: PublicOperation<Extract<EmployeePayrollInformationStatus, { status: 'received' }>, SubmitEmployeePayrollInformationInput>;
      requestEmployeeEvidence: PublicOperation<string, RequestEmployeeEvidenceInput>;
      submitOwnEmployeeEvidence: PublicOperation<true, SubmitEmployeeEvidenceInput>;
      getEmployeeEvidenceForReview: PublicOperation<EmployeeEvidenceReview, { readonly requestId: string }>;
      listAssignedEmployeeEvidence: PublicOperation<readonly AssignedEmployeeEvidence[], Record<string, never>>;
      reviewEmployeeEvidence: PublicOperation<true, ReviewEmployeeEvidenceInput>;
      prepareEmployeeOnboarding: PublicOperation<true, PrepareEmployeeOnboardingInput>;
      getOwnEmployeeOnboardingInstructions: PublicOperation<EmployeeOnboardingInstructions, Record<string, never>>;
      prepareContractorOnboarding: PublicOperation<ContractorOnboardingPreparation, Record<string, never>>;
      issueContractorInvitation: PublicOperation<ContractorInvitation, IssueContractorInvitationInput>;
      resendContractorInvitation: PublicOperation<ContractorInvitation, { readonly invitationId: string }>;
      redeemContractorInvitation: PublicOperation<ContractorInvitationRedemption, { readonly token: string }>;
      recordContractorStartChangeAgreement: PublicOperation<true, RecordContractorStartChangeInput>;
      reportOwnContractorStartChange: PublicOperation<ContractorStartChangeFollowup, ReportContractorStartChangeInput>;
      startContractorOnboarding: PublicOperation<ContractorOnboarding, StartContractorOnboardingInput>;
      listOwnContractorOnboardings: PublicOperation<readonly OwnContractorOnboardingSummary[], Record<string, never>>;
      assignContractorDocumentReview: PublicOperation<ContractorDocumentReview, AssignContractorDocumentReviewInput>;
      listOwnContractorDocumentReviews: PublicOperation<readonly ContractorDocumentReview[], Record<string, never>>;
      getOwnContractorDocumentReview: PublicOperation<ContractorDocumentReview, { readonly reviewId: string }>;
      submitOwnEmployeeI9SectionOne: PublicOperation<EmployeeI9SectionOneReceipt, SubmitEmployeeI9SectionOneInput>;
      getOwnEmployeeI9SectionOne: PublicOperation<EmployeeI9SectionOneReceipt, Record<string, never>>;
      recordFormI9Review: PublicOperation<RecordEmployeeI9ReviewOutput, RecordEmployeeI9ReviewInput>;
      getFormI9Review: PublicOperation<EmployeeI9ReviewStatus, GetEmployeeI9ReviewInput>;
    }>;
    readonly access: Readonly<{
      grantWorkspaceRole: PublicOperation<true, { readonly targetPrincipalId: string; readonly roleId: WorkspaceRoleId }>;
      revokeWorkspaceRole: PublicOperation<true, { readonly targetPrincipalId: string; readonly roleId: WorkspaceRoleId }>;
      getOwnWorkspacePermissions: PublicOperation<readonly string[], Record<string, never>>;
      listWorkspaceRoleAssignments: PublicOperation<readonly WorkspaceRoleAssignment[], Record<string, never>>;
      getContractorMembership: PublicOperation<ContractorMembership>;
      confirmOwnWorkplaceDeviceReceipt: PublicOperation<true, { readonly assetReference: string }>;
      recordOwnWorkplaceDeviceReturnHandoff: PublicOperation<true, { readonly assetReference: string }>;
      getOwnWorkplaceDeviceReturnStatus: PublicOperation<WorkplaceDeviceReturnStatus, { readonly assetReference: string }>;
      receiveWorkplaceDeviceReturn: PublicOperation<true, ReceiveWorkplaceDeviceInput>;
      getWorkplaceDeviceInventory: PublicOperation<WorkplaceDeviceInventory, { readonly assetReference: string }>;
      registerWorkplaceDevice: PublicOperation<true, RegisterWorkplaceDeviceInput>;
      reportLostWorkplaceDevice: PublicOperation<string, { readonly assetReference: string }>;
      assessWorkplaceDeviceIncident: PublicOperation<true, AssessWorkplaceDeviceIncidentInput>;
      getWorkplaceDeviceIncident: PublicOperation<WorkplaceDeviceIncident, { readonly incidentId: string }>;
      getOwnWorkplaceDeviceIncidentStatus: PublicOperation<WorkplaceDeviceIncidentStatus, { readonly incidentId: string }>;
      createSharedAccountGroup: PublicOperation<SharedAccountGroupCreated, CreateSharedAccountGroupInput>;
      removeSharedAccountGroupMember: PublicOperation<SharedAccountGroupDeparture, RemoveSharedAccountGroupMemberInput>;
      verifyOwnSharedAccountAuthenticator: PublicOperation<true, { readonly groupId: string; readonly authenticator: string }>;
      submitContractorEngagementAccessReview: PublicOperation<ContractorEngagementAccessReview, SubmitContractorEngagementAccessReviewInput>;
      approveContractorEngagementScope: PublicOperation<string, ApproveContractorEngagementScopeInput>;
      requestContractorEngagementAccess: PublicOperation<ContractorEngagementAccessRequest, RequestContractorEngagementAccessInput>;
      reviewSoftwareAccessAtSeparation: PublicOperation<SoftwareAccessSeparationReview, { readonly workerPrincipalId: string }>;
      getSoftwareAccessSeparationReview: PublicOperation<SoftwareAccessSeparationReview, { readonly workerPrincipalId: string }>;
      recordWorkerAccessSeparation: PublicOperation<true, RecordWorkerAccessSeparationInput>;
      processWorkerAccessSeparation: PublicOperation<true, ProcessWorkerAccessSeparationInput>;
      getWorkerAccessRemovalInventory: PublicOperation<WorkerAccessRemovalInventory, { readonly workerPrincipalId: string }>;
      getWorkerAccessRemoval: PublicOperation<WorkerAccessRemoval, { readonly workerPrincipalId: string }>;
      recordApprovedMoverAccessChange: PublicOperation<string, RecordApprovedMoverAccessChangeInput>;
      recordCurrentRoleAccessDecision: PublicOperation<CurrentRoleAccessDecision, { readonly changeId: string }>;
      requestOwnMoverAccess: PublicOperation<true, RequestOwnMoverAccessInput>;
      reconcileMoverAccess: PublicOperation<MoverAccessReconciliation, { readonly changeId: string }>;
      authorizeJoinerStart: PublicOperation<true, AuthorizeJoinerStartInput>;
      requestOwnAssignedRoleAccess: PublicOperation<string, { readonly entitlement: string }>;
      requestJoinerAccess: PublicOperation<string, RequestJoinerAccessInput>;
      approveJoinerAccess: PublicOperation<true, { readonly requestId: string }>;
      provisionJoinerAccess: PublicOperation<'provisioned' | 'start_not_reached', { readonly requestId: string }>;
      reviewJoinerProvisioningFailure: PublicOperation<true, ReviewJoinerProvisioningFailureInput>;
      getOwnJoinerAccessRequest: PublicOperation<JoinerAccessRequest, { readonly requestId: string }>;
      listOwnJoinerEntitlements: PublicOperation<readonly string[], Record<string, never>>;
    }>;
    readonly recruiting: Readonly<{
      openApprovedRequisition: PublicOperation<Requisition, ApprovedRequisitionInput>;
      getRequisition: PublicOperation<Requisition, { readonly requisitionId: string }>;
      requestRequisition: PublicOperation<RequisitionRequest, RequisitionRequestInput>;
      getRequisitionRequest: PublicOperation<RequisitionRequest, { readonly requestId: string }>;
      publishVacancy: PublicOperation<PublishedVacancy, PublicationInput>;
      getPublishedVacancy: PublicOperation<PublishedVacancy, { readonly vacancyId: string }>;
      recordShortlistDecision: PublicOperation<ShortlistDecision, ShortlistDecisionInput>;
      getShortlistDecision: PublicOperation<ShortlistDecision, { readonly decisionId: string }>;
      recordAssessmentOutcome: PublicOperation<AssessmentDecision, AssessmentDecisionInput>;
      assignAccommodationCoordinator: PublicOperation<AccommodationAssignment, AccommodationAssignmentInput>;
      submitAccommodationRequest: PublicOperation<AccommodationRequest, AccommodationRequestInput>;
      getAccommodationRequest: PublicOperation<AccommodationRequest, { readonly requestId: string }>;
      submitCandidateApplication: PublicOperation<CandidateApplication, SubmitCandidateApplicationInput>;
      withdrawCandidateApplication: PublicOperation<CandidateApplicationWithdrawal, WithdrawCandidateApplicationInput>;
      recordSelectionDecision: PublicOperation<SelectionDecision, RecordSelectionDecisionInput>;
      createOfferTerms: PublicOperation<OfferTerms, CreateOfferTermsInput>;
      sendOffer: PublicOperation<OfferResponseStatus, SendOfferInput>;
      reviewCandidateOffer: PublicOperation<CandidateOffer, ReviewCandidateOfferInput>;
      respondToOffer: PublicOperation<OfferResponseStatus, RespondToOfferInput>;
      getOfferResponseStatus: PublicOperation<OfferResponseStatus, GetOfferResponseStatusInput>;
      createLegalHold: PublicOperation<RecruitingLegalHold, {
        readonly claimId: string;
        readonly recordType: RecruitingRecordType;
        readonly recordId: string;
      }>;
      releaseLegalHold: PublicOperation<RecruitingLegalHold, { readonly holdId: string }>;
    }>;
    readonly workflow: Readonly<{
      acknowledgeRecordTransfer: PublicOperation<true, { readonly transferId: string }>;
      reportRecordTransferMismatch: PublicOperation<true, ReportRecordTransferMismatchInput>;
      resolveRecordTransferMismatch: PublicOperation<true, ResolveRecordTransferMismatchInput>;
      getRecordTransferMismatch: PublicOperation<RecordTransferMismatch, RecordTransferMismatchInput>;
      rejectLateRecordTransfer: PublicOperation<true, { readonly transferId: string }>;
      listOutstandingRecordTransfers: PublicOperation<readonly OutstandingRecordTransfer[], Record<string, never>>;
      authorizeRecordTransfer: PublicOperation<true, AuthorizeRecordTransferInput>;
      revokeRecordTransferPermission: PublicOperation<true, SendApprovedRecordInput>;
      getRecordTransferBlock: PublicOperation<RecordTransferBlock, SendApprovedRecordInput>;
      reportRecordTransferFailure: PublicOperation<true, SendApprovedRecordInput>;
      approveRecordTransferRecovery: PublicOperation<true, SendApprovedRecordInput>;
      listRecordTransferExceptions: PublicOperation<readonly RecordTransferException[], Record<string, never>>;
      reviewRecordTransferPriorOutcome: PublicOperation<RecordTransferPriorOutcome, SendApprovedRecordInput>;
      listRecordTransferMonitoringEntries: PublicOperation<readonly RecordTransferMonitoringEntry[], Record<string, never>>;
      reconcileRecordTransferGroup: PublicOperation<readonly RecordTransferGroupEntry[], RecordTransferGroupInput>;
      sendApprovedRecord: PublicOperation<string, SendApprovedRecordInput>;
      getRecordTransferResult: PublicOperation<RecordTransferResult, { readonly transferId: string }>;
      getReceivedRecordTransfer: PublicOperation<ReceivedRecordTransfer, { readonly transferId: string }>;
      manageRestrictedBusinessReview: PublicOperation<true, ManageRestrictedBusinessReviewInput>;
      getRestrictedBusinessReview: PublicOperation<RestrictedBusinessReview, { readonly requestId: string }>;
      recordRestrictedBusinessRequestInformation: PublicOperation<true, RecordRestrictedBusinessRequestInformationInput>;
      requestBusinessInformation: PublicOperation<true, RequestBusinessInformationInput>;
      supplyBusinessInformation: PublicOperation<true, SupplyBusinessInformationInput>;
      getBusinessRequestRoute: PublicOperation<ConfigureBusinessRequestRouteInput, { readonly businessArea: string }>;
      configureBusinessRequestRoute: PublicOperation<true, ConfigureBusinessRequestRouteInput>;
      submitBusinessRequest: PublicOperation<string, SubmitBusinessRequestInput>;
      resolveRoutinePolicyQuestion: PublicOperation<true, ResolveRoutinePolicyQuestionInput>;
      getRoutinePolicyQuestionForTriage: PublicOperation<RoutinePolicyQuestionTriage, { readonly requestId: string }>;
      getOwnBusinessRequest: PublicOperation<BusinessRequestReceipt, { readonly requestId: string }>;
      getContractorAgreementApprovalPolicy: PublicOperation<ContractorAgreementApprovalPolicy, Record<string, never>>;
      configureApprovalGroup: PublicOperation<ApprovalGroup, ConfigureApprovalGroupInput>;
      configureApprovalPolicy: PublicOperation<ApprovalPolicy, ConfigureApprovalPolicyInput>;
      requestApproval: PublicOperation<readonly PolicyApprovalAssignment[], RequestApprovalInput>;
      listApprovalRequestsForSubject: PublicOperation<readonly ApprovalRequestSummary[], RequestApprovalInput>;
      decideApprovalRequest: PublicOperation<PolicyApprovalAssignment, DecideApprovalRequestInput>;
    }>;
    readonly workforce: Readonly<{
      prepareWorkforceReportExport: PublicOperation<WorkforceReportExport, PrepareWorkforceReportExportInput>;
      prepareWorkforceTableForSharing: PublicOperation<WorkforceTableSharingDraft, PrepareWorkforceTableForSharingInput>;
      reviewOccupationSourceDisputes: PublicOperation<OccupationSourceDisputeReview, { profileId: string }>;
      prepareOccupationStaffingReport: PublicOperation<OccupationStaffingReport, Record<string, never>>;
      prepareTurnoverDefinitionDispute: PublicOperation<TurnoverDefinitionDispute, PrepareTurnoverDefinitionDisputeInput>;
      listAssignedTurnoverDefinitionDisputes: PublicOperation<readonly TurnoverDefinitionDispute[], Record<string, never>>;
      registerAnalyticsRetention: PublicOperation<true, AnalyticsRetentionRule>;
      getAnalyticsRetentionReview: PublicOperation<AnalyticsRetentionReview, { datasetId: string }>;
      recordAnalyticsRetentionDecision: PublicOperation<AnalyticsRetentionReview, AnalyticsRetentionDecisionInput>;
      requestWorkforceReportAccess: PublicOperation<true, RequestWorkforceReportAccessInput>;
      reviewWorkforceReportAccess: PublicOperation<WorkforceReportAccessDecision, WorkforceReportAccessRequestId>;
      getWorkforceReportAccessDecision: PublicOperation<WorkforceReportAccessDecision, WorkforceReportAccessRequestId>;
      readAuthorizedWorkforceReport: PublicOperation<WorkforceReportAssignmentDetail, WorkforceReportAccessRequestId>;
      presentAggregateTrend: PublicOperation<AggregateTrendPresentation, PresentAggregateTrendInput>;
      recordSolelyAutomatedDecisionAssessment: PublicOperation<true, SolelyAutomatedAssessmentInput>;
      recordAggregateActionReview: PublicOperation<true, RecordAggregateActionReviewInput>;
      getOwnTeamPlanningReport: PublicOperation<TeamPlanningReport, Record<string, never>>;
      prepareStaffingReport: PublicOperation<StaffingReport, PrepareStaffingReportInput>;
      createEmployeeProfile: PublicOperation<EmployeeProfile, CreateEmployeeProfileInput>;
      linkEmployeeProfileAccount: PublicOperation<EmployeeProfileAccountLink, LinkEmployeeProfileAccountInput>;
      submitContractorProfileCorrectionRequest: PublicOperation<ContractorProfileCorrectionRequest, SubmitContractorProfileCorrectionRequestInput>;
      getOwnContractorProfileCorrectionRequest: PublicOperation<ContractorProfileCorrectionRequest, { readonly requestId: string }>;
      listContractorProfileCorrectionRequests: PublicOperation<readonly ContractorProfileCorrectionRequest[], { readonly profileId: string }>;
      reviewContractorProfile: PublicOperation<ContractorProfileReview, { readonly profileId: string }>;
      getOwnContractorProfile: PublicOperation<ContractorSelfProfile>;
      linkContractorProfileAccount: PublicOperation<true, LinkContractorProfileAccountInput>;
      submitEmployeeInformationRequest: PublicOperation<EmployeeInformationRequest, SubmitEmployeeInformationRequestInput>;
      getOwnEmployeeInformationRequest: PublicOperation<EmployeeInformationRequest, { readonly requestId: string }>;
      listEmployeeInformationRequestsForReview: PublicOperation<readonly PendingEmployeeInformationRequest[], Record<string, never>>;
      decideEmployeeInformationRequest: PublicOperation<true, DecideEmployeeInformationRequestInput>;
      submitEmployeeEnrollmentElection: PublicOperation<EmployeeEnrollmentElection, SubmitEmployeeEnrollmentElectionInput>;
      getOwnEmployeeEnrollmentElection: PublicOperation<EmployeeEnrollmentElection, { readonly electionId: string }>;
      reportEmployeeEnrollmentLifeEvent: PublicOperation<EmployeeEnrollmentLifeEventReport, ReportEmployeeEnrollmentLifeEventInput>;
      getOwnEmployeeEnrollmentLifeEvent: PublicOperation<EmployeeEnrollmentLifeEventReport, { readonly reportId: string }>;
      submitDependentEligibilityEvidence: PublicOperation<DependentEligibilityEvidenceStatus, SubmitDependentEligibilityEvidenceInput>;
      getOwnDependentEligibilityEvidence: PublicOperation<DependentEligibilityEvidenceStatus, { readonly evidenceId: string }>;
      getDependentEligibilityEvidenceProgress: PublicOperation<DependentEligibilityEvidenceProgress, { readonly evidenceId: string }>;
      getDependentEligibilityEvidenceForReview: PublicOperation<DependentEligibilityEvidenceCandidate, { readonly evidenceId: string }>;
      reviewDependentEligibilityEvidence: PublicOperation<true, ReviewDependentEligibilityEvidenceInput>;
      requestEmployeeEnrollmentElectionCorrection: PublicOperation<true, RequestEmployeeEnrollmentElectionCorrectionInput>;
      getOwnEmployeeEnrollmentElectionCorrection: PublicOperation<EmployeeEnrollmentElectionCorrectionView, { readonly electionId: string }>;
      registerRetirementDeferralTerms: PublicOperation<true, RegisterRetirementDeferralTermsInput>;
      submitRetirementDeferralChange: PublicOperation<RetirementDeferralChange, SubmitRetirementDeferralChangeInput>;
      getOwnRetirementDeferralChange: PublicOperation<RetirementDeferralChange, { readonly electionId: string; readonly effectivePayrollDate: string }>;
      authorizeBenefitDeduction: PublicOperation<string, AuthorizeBenefitDeductionInput>;
      applyBenefitDeduction: PublicOperation<BenefitDeductionResult, ApplyBenefitDeductionInput>;
      listOwnBenefitDeductionHolds: PublicOperation<readonly BenefitDeductionHold[], Record<string, never>>;
      reconcileBenefitDeduction: PublicOperation<BenefitDeductionReconciliation, ReconcileBenefitDeductionInput>;
      getBenefitDeductionResult: PublicOperation<BenefitDeductionResult, ApplyBenefitDeductionInput>;
      recordRetirementWithholding: PublicOperation<string, RecordRetirementWithholdingInput>;
      recordRetirementDeposit: PublicOperation<true, RecordRetirementDepositInput>;
      getRetirementContribution: PublicOperation<RetirementContribution, { readonly withholdingId: string }>;
      openRetirementContributionDiscrepancy: PublicOperation<true, OpenRetirementContributionDiscrepancyInput>;
      confirmRetirementContributionCorrection: PublicOperation<true, { readonly withholdingId: string }>;
      getRetirementContributionDiscrepancy: PublicOperation<RetirementContributionDiscrepancy, { readonly withholdingId: string }>;
      getOwnRetirementContributionCorrection: PublicOperation<RetirementContributionCorrectionStatus, { readonly withholdingId: string }>;
      proposeEmployeeAgreementCorrection: PublicOperation<string, ProposeEmployeeAgreementCorrectionInput>;
      getEmployeeAgreementCorrection: PublicOperation<EmployeeAgreementCorrection, { readonly correctionId: string }>;
      publishContractorTerminationNotice: PublicOperation<true, PublishContractorTerminationNoticeInput>;
      getOwnContractorTerminationNotice: PublicOperation<OwnContractorTerminationNotice, { readonly proposalId: string }>;
      proposeAgreementTermination: PublicOperation<string, ProposeAgreementTerminationInput>;
      getAgreementTerminationProposal: PublicOperation<AgreementTerminationProposal, { readonly proposalId: string }>;
      scheduleAgreementRetention: PublicOperation<true, ScheduleAgreementRetentionInput>;
      reviewAgreementRetention: PublicOperation<AgreementRetentionReview, { readonly documentId: string }>;
      publishContractorAgreementTerms: PublicOperation<true, { readonly draftId: string }>;
      askOwnContractorDetailPurpose: PublicOperation<ContractorDetailPurposeQuestion, { readonly requestId: string }>;
      submitOwnContractorEvidenceCorrection: PublicOperation<true, SubmitOwnContractorDetailInput>;
      getOwnContractorEvidenceCorrectionStatus: PublicOperation<ContractorEvidenceCorrectionStatus, { readonly requestId: string }>;
      requestContractorEvidence: PublicOperation<string, RequestContractorDetailInput>;
      submitOwnContractorEvidence: PublicOperation<true, SubmitOwnContractorDetailInput>;
      readContractorEvidence: PublicOperation<ContractorEvidenceStatus, { readonly requestId: string }>;
      reviewContractorEvidence: PublicOperation<true, ReviewContractorEvidenceInput>;
      requestContractorDetail: PublicOperation<string, RequestContractorDetailInput>;
      submitOwnContractorDetail: PublicOperation<true, SubmitOwnContractorDetailInput>;
      listContractorDetailRequestStatuses: PublicOperation<readonly ContractorDetailRequestStatus[], { readonly contractorProfileId: string }>;
      getContractorAgreementStatus: PublicOperation<ContractorAgreementStatus, { readonly draftId: string }>;
      getOwnContractorAgreementTerms: PublicOperation<OwnContractorAgreementTerms, { readonly draftId: string }>;
      publishContractorAgreementAmendment: PublicOperation<true, { readonly amendmentId: string }>;
      compareOwnContractorAgreementAmendments: PublicOperation<ContractorAgreementAmendmentComparison, CompareContractorAgreementAmendmentsInput>;
      proposeContractorAgreementAmendment: PublicOperation<string, ProposeContractorAgreementAmendmentInput>;
      getContractorAgreementAmendment: PublicOperation<ContractorAgreementAmendment, { readonly amendmentId: string }>;
      recordContractorAgreementDraft: PublicOperation<string, RecordContractorAgreementDraftInput>;
      getContractorAgreementDraft: PublicOperation<ContractorAgreementDraft, { readonly draftId: string }>;
      recordAgreementDocument: PublicOperation<string, RecordAgreementDocumentInput>;
      getAgreementDocument: PublicOperation<AgreementDocument, { readonly documentId: string }>;
      recordAgreementTerm: PublicOperation<string, RecordAgreementTermInput>;
      publishContractorRenewalProposal: PublicOperation<true, { readonly reviewId: string }>;
      getOwnContractorRenewalProposal: PublicOperation<OwnContractorRenewalProposal, { readonly reviewId: string }>;
      reviewAgreementRenewal: PublicOperation<AgreementRenewalReview, ReviewAgreementRenewalInput>;
      proposeEmployeeAgreementAmendment: PublicOperation<string, ProposeEmployeeAgreementAmendmentInput>;
      publishEmployeeAgreementAmendment: PublicOperation<true, { readonly amendmentId: string }>;
      getOwnEmployeeAgreementAmendment: PublicOperation<OwnEmployeeAgreementAmendment, { readonly amendmentId: string }>;
      designateEmployeeConcernContact: PublicOperation<true, DesignateEmployeeConcernContactInput>;
      inviteToGrievanceMeeting: PublicOperation<string, InviteToGrievanceMeetingInput>;
      requestGrievanceMeetingCompanion: PublicOperation<true, RequestGrievanceMeetingCompanionInput>;
      respondToGrievanceMeetingCompanion: PublicOperation<true, RespondToGrievanceMeetingCompanionInput>;
      getGrievanceMeetingCompanion: PublicOperation<GrievanceMeetingCompanion, { readonly meetingId: string }>;
      getAlternateConcernContact: PublicOperation<AlternateConcernContact, Record<string, never>>;
      submitAccessibleConcern: PublicOperation<string, SubmitAccessibleConcernInput>;
      listAccessibleConcernsForTriage: PublicOperation<readonly AccessibleConcernForTriage[], Record<string, never>>;
      submitEmployeeGrievanceAppeal: PublicOperation<true, SubmitEmployeeGrievanceAppealInput>;
      assignEmployeeGrievanceAppeal: PublicOperation<true, AssignEmployeeGrievanceAppealInput>;
      getEmployeeGrievanceAppealForReview: PublicOperation<EmployeeGrievanceAppealForReview, { readonly grievanceId: string }>;
      recordEmployeeGrievanceOutcome: PublicOperation<true, RecordEmployeeGrievanceOutcomeInput>;
      publishEmployeeGrievanceOutcome: PublicOperation<true, { readonly grievanceId: string }>;
      getOwnEmployeeGrievanceOutcome: PublicOperation<EmployeeGrievanceOutcome, { readonly grievanceId: string }>;
      designateLocalWorkReviewOwner: PublicOperation<true, DesignateLocalWorkReviewOwnerInput>;
      recordCrossBorderWorkApproval: PublicOperation<true, RecordCrossBorderWorkApprovalInput>;
      reassessCrossBorderWork: PublicOperation<string, ReassessCrossBorderWorkInput>;
      updateLocalWorkReviewHandoff: PublicOperation<true, UpdateLocalWorkReviewHandoffInput>;
      listOverdueLocalWorkReviews: PublicOperation<readonly OverdueLocalWorkReview[], Record<string, never>>;
      recordWorkerMobilityArrangement: PublicOperation<true, RecordWorkerMobilityArrangementInput>;
      requestWorkerMobilityFollowup: PublicOperation<WorkerMobilityFollowup, { readonly proposalId: string }>;
      listWorkerMobilityFollowups: PublicOperation<readonly WorkerMobilityFollowup[], Record<string, never>>;
      correctWorkerMobilityRequest: PublicOperation<string, CorrectWorkerMobilityRequestInput>;
      submitWorkerMobilityRequest: PublicOperation<string, SubmitWorkerMobilityRequestInput>;
      getOwnWorkerMobilityRequest: PublicOperation<WorkerMobilityRequest, { readonly proposalId: string }>;
      recordCrossBorderWorkProposal: PublicOperation<string, CrossBorderWorkProposalInput>;
      getCrossBorderWorkReview: PublicOperation<CrossBorderWorkReview, { readonly proposalId: string }>;
      submitEmployeeGrievance: PublicOperation<string, SubmitEmployeeGrievanceInput>;
      getEmployeeGrievanceForAssessment: PublicOperation<EmployeeGrievanceForAssessment, { readonly grievanceId: string }>;
      submitEmployeeManagerConcern: PublicOperation<string, SubmitEmployeeManagerConcernInput>;
      designateUrgentSafetyResponder: PublicOperation<true, DesignateUrgentSafetyResponderInput>;
      escalateEmployeeConcernRisk: PublicOperation<string, EscalateEmployeeConcernRiskInput>;
      escalateUrgentSafetyConcern: PublicOperation<string, EscalateUrgentSafetyConcernInput>;
      listUrgentSafetyAlerts: PublicOperation<readonly UrgentSafetyAlert[], Record<string, never>>;
      discloseEmployeeConcernConflict: PublicOperation<true, DiscloseEmployeeConcernConflictInput>;
      listEmployeeConcernConflictReferrals: PublicOperation<readonly EmployeeConcernConflictReferral[], Record<string, never>>;
      reassignEmployeeConcern: PublicOperation<true, ReassignEmployeeConcernInput>;
      preserveEmployeeConcernForCharge: PublicOperation<true, PreserveEmployeeConcernForChargeInput>;
      recordEmployeeConcernChargeDisposition: PublicOperation<true, RecordEmployeeConcernChargeDispositionInput>;
      publishEmployeeConcernInvestigationUpdate: PublicOperation<true, PublishEmployeeConcernInvestigationUpdateInput>;
      recordEmployeeConcernAssessment: PublicOperation<true, RecordEmployeeConcernAssessmentInput>;
      acknowledgeEmployeeManagerConcern: PublicOperation<true, { readonly concernId: string }>;
      sendEmployeeConcernConfidentialityNotice: PublicOperation<true, { readonly concernId: string }>;
      getOwnEmployeeConcernConfidentialityNotice: PublicOperation<EmployeeConcernConfidentialityNotice, { readonly concernId: string }>;
      routeEmployeeManagerConcern: PublicOperation<string, RouteEmployeeManagerConcernInput>;
      reportPossibleRetaliation: PublicOperation<string, ReportPossibleRetaliationInput>;
      listRetaliationReportsForAssessment: PublicOperation<readonly EmployeeRetaliationReport[], { readonly concernId: string }>;
      getEmployeeManagerConcernEvidence: PublicOperation<EmployeeManagerConcernEvidence, { readonly concernId: string; readonly evidenceId: string }>;
      addEmployeeManagerConcernEvidence: PublicOperation<EmployeeManagerConcernEvidenceReceipt, AddEmployeeManagerConcernEvidenceInput>;
      getOwnEmployeeManagerConcern: PublicOperation<EmployeeManagerConcernReceipt, { readonly concernId: string }>;
      getEmployeeManagerConcernForTriage: PublicOperation<EmployeeManagerConcernForTriage, { readonly concernId: string }>;
      reviewEmployeeWrittenParticulars: PublicOperation<EmployeeWrittenParticularsReview, ReviewEmployeeWrittenParticularsInput>;
      reviewEmployeeAgreementLocation: PublicOperation<EmployeeAgreementLocationReview, { readonly agreementId: string }>;
      reportEmployeeAgreementSignatureFailure: PublicOperation<EmployeeAgreementSignatureFailure, ReportEmployeeAgreementSignatureFailureInput>;
      getOwnEmployeeAgreementSignatureFailure: PublicOperation<EmployeeAgreementSignatureFailure, { readonly agreementId: string; readonly attemptId: string }>;
      declineEmployeeAgreement: PublicOperation<EmployeeAgreementDecline, { readonly agreementId: string }>;
      getOwnEmployeeAgreementDecline: PublicOperation<EmployeeAgreementDecline, { readonly agreementId: string }>;
      signEmployeeAgreement: PublicOperation<EmployeeAgreementSignature, SignEmployeeAgreementInput>;
      getOwnEmployeeAgreementSignature: PublicOperation<EmployeeAgreementSignature, { readonly agreementId: string }>;
      sendApprovedEmployeeAgreement: PublicOperation<EmployeeAgreementSignatureRequest, SendApprovedEmployeeAgreementInput>;
      publishEmployeeAgreementTerms: PublicOperation<true, { readonly agreementId: string }>;
      getOwnEmployeeAgreementTerms: PublicOperation<OwnEmployeeAgreementTerms, { readonly agreementId: string }>;
      recordEmployeeAgreementDraft: PublicOperation<string, RecordEmployeeAgreementDraftInput>;
      getEmployeeAgreementDraft: PublicOperation<EmployeeAgreementDraft, { readonly agreementId: string }>;
      recordEmployeeAgreementProgress: PublicOperation<EmployeeAgreementProgress, RecordEmployeeAgreementProgressInput>;
      getEmployeeAgreementProgress: PublicOperation<EmployeeAgreementProgress, { readonly agreementId: string }>;
      reviewHealthContinuation: PublicOperation<HealthContinuationReview, ReviewHealthContinuationInput>;
      recordBenefitEligibilityReview: PublicOperation<true, RecordBenefitEligibilityReviewInput>;
      getBenefitEligibilityReview: PublicOperation<BenefitEligibilityReview, BenefitEligibilityReviewTarget>;
      issueEmployeeEnrollmentDeadlineNotice: PublicOperation<true, IssueEmployeeEnrollmentDeadlineNoticeInput>;
      getOwnEmployeeEnrollmentDeadlineNotice: PublicOperation<EmployeeEnrollmentDeadlineNotice, { readonly enrollmentId: string }>;
      submitBenefitElectionDispute: PublicOperation<true, SubmitBenefitElectionDisputeInput>;
      decideBenefitElectionDispute: PublicOperation<true, DecideBenefitElectionDisputeInput>;
      getBenefitElectionDispute: PublicOperation<BenefitElectionDispute, { readonly electionId: string }>;
      publishEmployeeEnrollment: PublicOperation<string, PublishEmployeeEnrollmentInput>;
      getOwnEmployeeEnrollment: PublicOperation<EmployeeEnrollment, { readonly enrollmentId: string }>;
      getOwnEmployeeProfile: PublicOperation<EmployeeSelfProfile>;
      submitEmployeeProfileCorrectionRequest: PublicOperation<
        EmployeeProfileCorrectionRequestSubmission,
        SubmitEmployeeProfileCorrectionRequestInput
      >;
      listPendingEmployeeProfileCorrectionRequests: PublicOperation<
        readonly EmployeeProfileCorrectionRequestReview[],
        { readonly profileId: string }
      >;
      decideEmployeeProfileCorrectionRequest: PublicOperation<
        EmployeeProfileCorrectionDecision,
        DecideEmployeeProfileCorrectionRequestInput
      >;
      getOwnEmployeeProfileCorrectionRequest: PublicOperation<
        EmployeeProfileCorrectionRequestOutcome,
        { readonly requestId: string }
      >;
      recordEmployeeProfileStatusChange: PublicOperation<
        EmployeeProfileStatusChange,
        EmployeeProfileStatusChangeInput
      >;
      listEmployeeProfileStatusHistory: PublicOperation<
        readonly EmployeeProfileStatusChange[],
        { readonly profileId: string }
      >;
    }>;
    readonly commerce: Readonly<{
      publishOrderOffer: PublicOperation<true, PublishOrderOfferInput>;
      checkOrderAvailability: PublicOperation<OrderAvailability, CheckOrderAvailabilityInput>;
      confirmCustomerOrder: PublicOperation<ConfirmedCustomerOrder, ConfirmCustomerOrderInput>;
      getOrderForFulfillment: PublicOperation<ConfirmedOrderForFulfillment, { orderReference: string }>;
      reportOrderCapacityConstraint: PublicOperation<true, ReportOrderCapacityConstraintInput>;
      getOrderCapacityReview: PublicOperation<OrderCapacityReview, { orderReference: string }>;
      startOrderFulfillment: PublicOperation<true, { orderReference: string }>;
      recordFailedDeliveryAttempt: PublicOperation<true, FailedDeliveryAttemptInput>;
      getFailedDeliveryAttempt: PublicOperation<FailedDeliveryAttempt, { attemptReference: string }>;
      requestCustomerOrderChange: PublicOperation<CustomerOrderChangeReceipt, RequestCustomerOrderChangeInput>;
      getCustomerOrderChangeForReview: PublicOperation<CustomerOrderChangeReview, { requestReference: string }>;
      approveCustomerOrderChange: PublicOperation<true, { requestReference: string }>;
      applyApprovedCustomerOrderChange: PublicOperation<true, { requestReference: string }>;
      getAppliedCustomerOrderChange: PublicOperation<AppliedCustomerOrderChange, { requestReference: string }>;
      assignDeliverySupportOwner: PublicOperation<true, AssignDeliverySupportOwnerInput>;
      submitDeliverySupportRequest: PublicOperation<DeliverySupportReceipt, SubmitDeliverySupportRequestInput>;
      recordDeliverySupportResponseCommitment: PublicOperation<true, RecordDeliverySupportResponseCommitmentInput>;
      escalateDeliverySupportRequest: PublicOperation<DeliverySupportEscalationReceipt, { requestReference: string }>;
      getAssignedDeliverySupportEscalation: PublicOperation<DeliverySupportEscalation, { requestReference: string }>;
      getOwnDeliverySupportStatus: PublicOperation<DeliverySupportStatus, { requestReference: string }>;
      configureDeliverySupportRetention: PublicOperation<true, ConfigureDeliverySupportRetentionInput>;
      recordDeliverySupportResolution: PublicOperation<true, RecordDeliverySupportResolutionInput>;
      closeDeliverySupportRequest: PublicOperation<true, { requestReference: string }>;
      getOwnDeliverySupportResolution: PublicOperation<DeliverySupportResolution, { requestReference: string }>;
      getAssignedDeliverySupportRequest: PublicOperation<DeliverySupportRequest, { requestReference: string }>;
      collectOfferingReviewEvidence: PublicOperation<true, CollectOfferingReviewEvidenceInput>;
      recordOfferingReviewDecision: PublicOperation<true, RecordOfferingReviewDecisionInput>;
      getOfferingReview: PublicOperation<OfferingReview, { reviewReference: string }>;
      approveOfferingRevision: PublicOperation<true, ApproveOfferingRevisionInput>;
      publishApprovedOfferingRevision: PublicOperation<true, { revisionReference: string }>;
      getOfferingDescriptionVersions: PublicOperation<OfferingDescriptionVersions, { offerId: string }>;
      getConfirmedCustomerOrder: PublicOperation<CustomerOrder, { orderReference: string }>;
    }>;
    readonly projects: Readonly<{
      registerProjectAsset: PublicOperation<true, RegisterProjectAssetInput>;
      assignProjectAsset: PublicOperation<true, AssignProjectAssetInput>;
      getProjectAsset: PublicOperation<ProjectAsset, { assetId: string }>;
      acceptProjectDeliverable: PublicOperation<true, AcceptProjectDeliverableInput>;
      closeProject: PublicOperation<true, CloseProjectInput>;
      getProjectCloseout: PublicOperation<ProjectCloseoutReview, { planId: string }>;
      recordMilestoneProgress: PublicOperation<true, RecordMilestoneProgressInput>;
      getMilestoneReview: PublicOperation<ProjectMilestoneReview, ProjectMilestoneInput>;
      requestBudgetException: PublicOperation<true, RequestBudgetExceptionInput>;
      getBudgetException: PublicOperation<BudgetExceptionReview, { exceptionId: string }>;
      recordProjectRisk: PublicOperation<true, RecordProjectRiskInput>;
      escalateProjectRisk: PublicOperation<true, { riskId: string }>;
      getProjectRiskForReview: PublicOperation<ProjectRiskReview, { riskId: string }>;
      proposeScopeChange: PublicOperation<true, ProposeScopeChangeInput>;
      getScopeChangeForReview: PublicOperation<ProjectScopeChange, { changeId: string }>;
      submitProjectPlan: PublicOperation<true, SubmitProjectPlanInput>;
      recordProjectTask: PublicOperation<true, RecordProjectTaskInput>;
      confirmProjectMemberCapacity: PublicOperation<true, ConfirmProjectMemberCapacityInput>;
      assignProjectTask: PublicOperation<true, AssignProjectTaskInput>;
      reportProjectTaskDelay: PublicOperation<true, ReportProjectTaskDelayInput>;
      acknowledgeProjectTaskForecast: PublicOperation<true, AcknowledgeProjectTaskForecastInput>;
      getProjectTaskForecastReview: PublicOperation<ProjectTaskForecastReview, { taskId: string }>;
      getProjectTask: PublicOperation<ProjectTask, { taskId: string }>;
      getProjectPlanTaskAssignments: PublicOperation<readonly ProjectPlanTaskAssignment[], { planId: string }>;
      getProjectPlanForReview: PublicOperation<ProjectPlan, { planId: string }>;
    }>;
    readonly procurement: Readonly<{
      submitDeliveredGoodsInvoice: PublicOperation<string, SubmitDeliveredGoodsInvoiceInput>;
      getDeliveredGoodsInvoiceForReview: PublicOperation<DeliveredGoodsInvoice, { readonly invoiceId: string }>;
      reportSupplierOrderDelay: PublicOperation<true, ReportSupplierOrderDelayInput>;
      assignOrderToSupplier: PublicOperation<true, AssignOrderToSupplierInput>;
      confirmSupplierOrder: PublicOperation<true, ConfirmSupplierOrderInput>;
      getSupplierOrder: PublicOperation<SupplierOrder, { readonly orderReference: string }>;
      recordSupplierEvidence: PublicOperation<true, RecordSupplierEvidenceInput>;
      reviewSupplierEvidence: PublicOperation<SupplierEvidenceReview, { readonly supplierId: string }>;
      recordSupplierDeliveryFailure: PublicOperation<true, RecordSupplierDeliveryFailureInput>;
      getSupplierDeliveryFailure: PublicOperation<SupplierDeliveryFailure, { readonly failureReference: string }>;
      escalateSupplierRiskFinding: PublicOperation<true, EscalateSupplierRiskFindingInput>;
      getAssignedSupplierRiskFinding: PublicOperation<SupplierRiskFinding, { readonly findingReference: string }>;
      recordSupplierEvaluation: PublicOperation<true, RecordSupplierEvaluationInput>;
      getSupplierEvaluation: PublicOperation<SupplierEvaluation, { readonly evaluationReference: string }>;
      placeReceivingSafetyHold: PublicOperation<true, PlaceReceivingSafetyHoldInput>;
      clearReceivingSafetyHold: PublicOperation<true, ClearReceivingSafetyHoldInput>;
      getReceivingSafetyHold: PublicOperation<ReceivingSafetyHold, ReceivingSafetyHoldKey>;
      reportStockCountDiscrepancy: PublicOperation<true, ReportStockCountDiscrepancyInput>;
      getStockCountDiscrepancy: PublicOperation<StockCountDiscrepancy, { readonly countReference: string }>;
      registerReceivingOrder: PublicOperation<true, RegisterReceivingOrderInput>;
      recordGoodsReceipt: PublicOperation<GoodsReceipt, RecordGoodsReceiptInput>;
      getReceivingOrderStatus: PublicOperation<ReceivingOrderStatus, { readonly orderReference: string }>;
      reviewSupplierInvoice: PublicOperation<SupplierInvoiceReview, ReviewSupplierInvoiceInput>;
      getSupplierInvoiceReview: PublicOperation<SupplierInvoiceReview, { readonly reviewId: string }>;
      configurePurchaseApprovalLimit: PublicOperation<ConfigurePurchaseApprovalLimitInput, ConfigurePurchaseApprovalLimitInput>;
      rejectPurchaseOutsideAuthority: PublicOperation<RejectedPurchaseRequest, { readonly requestId: string }>;
      getOwnRejectedPurchaseRequest: PublicOperation<RejectedPurchaseRequest, { readonly requestId: string }>;
      returnPurchaseRequest: PublicOperation<ReturnedPurchaseRequest, ReturnPurchaseRequestInput>;
      getOwnReturnedPurchaseRequest: PublicOperation<ReturnedPurchaseRequest, { readonly requestId: string }>;
      approvePurchaseRequest: PublicOperation<PurchaseRequestApproval, { readonly requestId: string }>;
      submitBusinessNeedRequest: PublicOperation<BusinessNeedRequest, SubmitBusinessNeedRequestInput>;
      assignBusinessNeedRequest: PublicOperation<AssignedBusinessNeedRequest, AssignBusinessNeedRequestInput>;
      getAssignedBusinessNeedRequestQueue: PublicOperation<readonly AssignedBusinessNeedRequest[], Record<string, never>>;
      getAssignedBusinessNeedRequest: PublicOperation<AssignedBusinessNeedRequest, { readonly requestId: string }>;
      proposeSupplier: PublicOperation<ProposedSupplier, ProposeSupplierInput>;
    }>;
    readonly finance: Readonly<{
      recordPayrollResultReview: PublicOperation<true, RecordPayrollResultReviewInput>;
      decidePayrollResult: PublicOperation<true, DecidePayrollResultInput>;
      getPayrollResultReview: PublicOperation<PayrollResultReview, { payrollId: string }>;
      recordPayrollPaymentObservation: PublicOperation<true, RecordPayrollPaymentObservationInput>;
      recordIssuedCustomerInvoice: PublicOperation<true, IssuedCustomerInvoiceInput>;
      submitCustomerBillingDispute: PublicOperation<CustomerBillingDisputeReceipt, CustomerBillingDisputeInput>;
      getCustomerBillingDispute: PublicOperation<CustomerBillingDisputeReview, { disputeReference: string }>;
      recordBillingCompletion: PublicOperation<true, RecordBillingCompletionInput>;
      handoffBillingCompletion: PublicOperation<true, { completionId: string }>;
      getBillingCompletion: PublicOperation<BillingCompletion, { completionId: string }>;
      getPayrollPaymentStatus: PublicOperation<PayrollPaymentStatus, { payrollId: string }>;
      confirmUsWageStatementCorrection: PublicOperation<true, ConfirmUsWageStatementCorrectionInput>;
      approveUsWageStatementCorrection: PublicOperation<true, UsWageStatementCorrectionId>;
      recordUsWageStatementCorrectionFiling: PublicOperation<true, RecordUsWageStatementCorrectionFilingInput>;
      getUsWageStatementCorrection: PublicOperation<UsWageStatementCorrection, UsWageStatementCorrectionId>;
      reviewUsContractorReporting: PublicOperation<UsContractorReportingReview, ReviewUsContractorReportingInput>;
      prepareUsWageStatementDelivery: PublicOperation<true, PrepareUsWageStatementDeliveryInput>;
      setOwnUsWageStatementConsent: PublicOperation<true, SetUsWageStatementConsentInput>;
      furnishUsWageStatement: PublicOperation<true, FurnishUsWageStatementInput>;
      getOwnUsWageStatementDelivery: PublicOperation<UsWageStatementDelivery, Record<string, never>>;
      reportOwnUsWageStatementIssue: PublicOperation<true, ReportUsWageStatementIssueInput>;
      getOwnUsWageStatementIssue: PublicOperation<UsWageStatementIssue, { issueId: string }>;
      listPendingUsWageStatementIssues: PublicOperation<readonly UsWageStatementIssue[], Record<string, never>>;
      reviewUsWageStatementIssue: PublicOperation<true, ReviewUsWageStatementIssueInput>;
      reviewUsWageReporting: PublicOperation<UsWageReportingReview, ReviewUsWageReportingInput>;
      publishEmployeePayStatement: PublicOperation<true, PublishEmployeePayStatementInput>;
      getOwnEmployeePayStatement: PublicOperation<EmployeePayStatement, { payrollId: string }>;
      reviewPayrollInputs: PublicOperation<PayrollInputReview, ReviewPayrollInputsInput>;
      recordContractorCommercialTerms: PublicOperation<true, RecordContractorCommercialTermsInput>;
      getContractorInvoiceForReview: PublicOperation<ContractorInvoiceReview, { invoiceId: string }>;
      getContractorCommercialTermsReadiness: PublicOperation<ContractorCommercialTermsReadiness, ContractorCommercialTermsSubject>;
      submitContractorInvoice: PublicOperation<ContractorInvoice, SubmitContractorInvoiceInput>;
      returnContractorInvoiceForCorrection: PublicOperation<true, ReturnContractorInvoiceInput>;
      correctOwnContractorInvoice: PublicOperation<true, CorrectContractorInvoiceInput>;
      approveContractorInvoice: PublicOperation<true, { readonly invoiceId: string }>;
      recordContractorInvoicePaymentRejection: PublicOperation<true, RecordContractorInvoicePaymentRejectionInput>;
      getOwnContractorInvoice: PublicOperation<ContractorInvoice, { readonly invoiceId: string }>;
      recordReimbursementPaymentRejection: PublicOperation<true, RecordReimbursementPaymentRejectionInput>;
      getReimbursementPaymentException: PublicOperation<ReimbursementPaymentRejection, { readonly claimId: string }>;
      recordSupplierInvoiceApproval: PublicOperation<string, ApproveSupplierInvoiceInput>;
      recordSupplierInvoiceAccounting: PublicOperation<true, RecordSupplierInvoiceAccountingInput>;
      getSupplierInvoiceAccounting: PublicOperation<SupplierInvoiceAccounting, { readonly invoiceId: string }>;
      recordPaymentReconciliationSources: PublicOperation<string, PaymentReconciliationSources>;
      reconcilePaymentRecords: PublicOperation<true, { readonly reconciliationId: string }>;
      getPaymentReconciliation: PublicOperation<PaymentReconciliationResult, { readonly reconciliationId: string }>;
      recordPostedAccountingEntry: PublicOperation<string, RecordPostedAccountingEntryInput>;
      recordAccountingCorrection: PublicOperation<true, RecordAccountingCorrectionInput>;
      getAccountingEntryHistory: PublicOperation<AccountingEntryHistory, { readonly entryId: string }>;
      prepareFinancialReport: PublicOperation<FinancialReport, PrepareFinancialReportInput>;
      recordWorkAssetAcquisition: PublicOperation<string, RecordWorkAssetAcquisitionInput>;
      getWorkAssetAcquisition: PublicOperation<WorkAssetAcquisition, { readonly assetId: string }>;
      submitExpenseClaim: PublicOperation<ExpenseClaim, SubmitExpenseClaimInput>;
      getOwnExpenseClaim: PublicOperation<OwnExpenseClaimDetails, GetOwnExpenseClaimInput>;
      getExpenseClaimForReview: PublicOperation<ExpenseClaimDetails, GetOwnExpenseClaimInput>;
      returnExpenseClaim: PublicOperation<ExpenseClaim, ReturnExpenseClaimInput>;
      correctReturnedExpenseClaim: PublicOperation<ExpenseClaim, CorrectReturnedExpenseClaimInput>;
    }>;
    readonly timekeeping: Readonly<{
      reviewContractorTime: PublicOperation<true, ReviewContractorTimeInput>;
      getOwnContractorTimeRecord: PublicOperation<ContractorTimeRecord, ContractorTimeRecordInput>;
      registerContractorTimeEngagement: PublicOperation<string, RegisterContractorTimeEngagementInput>;
      submitContractorTime: PublicOperation<true, SubmitContractorTimeInput>;
      requestContractorTimeCorrection: PublicOperation<ContractorTimeCorrection, RequestContractorTimeCorrectionInput>;
      decideContractorTimeCorrection: PublicOperation<true, DecideContractorTimeCorrectionInput>;
      getOwnContractorTimeCorrection: PublicOperation<ContractorTimeCorrection, { readonly correctionId: string }>;
      reviewWorkedShift: PublicOperation<WorkedShiftReview, ReviewWorkedShiftInput>;
      getOwnWorkedShiftReview: PublicOperation<WorkedShiftReview, { readonly workedShiftId: string }>;
      recordWorkedShift: PublicOperation<WorkedShift, RecordWorkedShiftInput>;
      getOwnSchedule: PublicOperation<OwnSchedule, ReviewOwnScheduleInput>;
      decideTimeAwayRequest: PublicOperation<true, DecideTimeAwayRequestInput>;
      assignTimeAwayRequestDecision: PublicOperation<true, AssignTimeAwayRequestDecisionInput>;
      listAssignedPendingTimeAwayRequests: PublicOperation<readonly AssignedTimeAwayRequest[], Record<string, never>>;
      decideAssignedTimeAwayRequest: PublicOperation<true, DecideTimeAwayRequestInput>;
      recordPublicHoliday: PublicOperation<true, RecordPublicHolidayInput>;
      getOwnHolidayCalendar: PublicOperation<OwnHolidayCalendar, ReviewOwnScheduleInput>;
      confirmShiftDisplayPolicy: PublicOperation<true, { readonly timeZone: string }>;
      getOwnWorkedShiftTime: PublicOperation<WorkedShiftTimeReview, { readonly workedShiftId: string }>;
      reconcilePayrollTime: PublicOperation<PayrollTimeReconciliation, ReconcilePayrollTimeInput>;
      getPayrollTimeReconciliation: PublicOperation<PayrollTimeReconciliation, { readonly reconciliationReference: string }>;
      registerTimeAwayPolicy: PublicOperation<true, { readonly policyReference: string }>;
      submitTimeAwayRequest: PublicOperation<string, SubmitTimeAwayRequestInput>;
      getOwnTimeAwayRequest: PublicOperation<TimeAwayRequest, { readonly requestId: string }>;
      listOwnTimeAwayRequests: PublicOperation<readonly TimeAwayRequest[], Record<string, never>>;
      listTimeAwayPolicyReferences: PublicOperation<readonly string[], Record<string, never>>;
      configureWorkedShiftApprovalRoute: PublicOperation<true, ConfigureWorkedShiftApprovalRouteInput>;
      getPendingWorkedShiftApprovalRoute: PublicOperation<WorkedShiftApprovalRoute, { readonly workedShiftId: string }>;
      reviewScheduleConflicts: PublicOperation<ScheduleConflictReview, ReviewScheduleConflictsInput>;
      publishSchedule: PublicOperation<PublishedSchedule, PublishScheduleInput>;
      requestWorkedShiftCorrection: PublicOperation<
        OwnWorkedShiftCorrection,
        RequestWorkedShiftCorrectionInput
      >;
      getOwnWorkedShiftCorrection: PublicOperation<
        OwnWorkedShiftCorrection,
        GetOwnWorkedShiftCorrectionInput
      >;
      getPendingWorkedShiftCorrection: PublicOperation<
        OwnWorkedShiftCorrection,
        GetPendingWorkedShiftCorrectionInput
      >;
      approveWorkedShiftCorrection: PublicOperation<
        OwnWorkedShiftCorrection,
        ApproveWorkedShiftCorrectionInput
      >;
      declineWorkedShiftCorrection: PublicOperation<
        OwnWorkedShiftCorrection,
        DeclineWorkedShiftCorrectionInput
      >;
      documentTimeRecordException: PublicOperation<
        TimeRecordExceptionNote,
        DocumentTimeRecordExceptionInput
      >;
    }>;
    readonly talent: Readonly<{
      recordMissedObjectiveDeadline: PublicOperation<MissedObjectiveOutcome, RecordMissedObjectiveInput>;
      getMissedObjectiveDeadline: PublicOperation<MissedObjectiveOutcome, MissedObjectiveInput>;
      recordPerformanceFeedback: PublicOperation<true, RecordPerformanceFeedbackInput>;
      reviewPerformanceHandoff: PublicOperation<PerformanceHandoff, PerformanceHandoffInput>;
      recordCriticalSuccessionRole: PublicOperation<true, CriticalSuccessionRole>;
      recordSuccessionEvidence: PublicOperation<true, SuccessionEvidence>;
      reviewSuccessionCoverage: PublicOperation<readonly SuccessionCoverage[], Record<string, never>>;
      recordQualificationEvidence: PublicOperation<QualificationEvidence, RecordQualificationEvidenceInput>;
      getQualificationEvidence: PublicOperation<QualificationEvidenceStatus, { readonly id: string }>;
      reviewLearningAssignmentStatus: PublicOperation<readonly LearningAssignmentStatus[], ReviewLearningAssignmentStatusInput>;
      recordOwnLearningCompletion: PublicOperation<LearningCompletion, RecordOwnLearningCompletionInput>;
      recordOwnPerformanceObjective: PublicOperation<PerformanceObjective, RecordOwnPerformanceObjectiveInput>;
      recordOwnPerformanceReviewResponse: PublicOperation<
        PerformanceReviewResponse,
        RecordOwnPerformanceReviewResponseInput
      >;
      reportOwnLearningAccessBarrier: PublicOperation<
        LearningAccessBarrierReport,
        ReportOwnLearningAccessBarrierInput
      >;
      recordPerformanceRecordCorrection: PublicOperation<
        PerformanceRecordCorrection,
        RecordPerformanceRecordCorrectionInput
      >;
    }>;
  };
  readonly bootstrap: Wyatt['bootstrap'] & {
    readonly organization: Readonly<{
      createWorkspace: PublicBootstrapOperation<Workspace, CreateWorkspaceInput>;
    }>;
  };
}

export interface WyattApplicationAdapters extends WyattAdapters {
  readonly organizationBaseDomain: string;
  readonly workspaceProfiles?: WorkspaceProfileReader;
}

export function createWyattApplication(adapters: WyattApplicationAdapters): WyattApplication {
  if (adapters.modules?.organization) {
    throw new Error('organization is registered by createWyattApplication');
  }
  if (adapters.modules?.onboarding) {
    throw new Error('onboarding is registered by createWyattApplication');
  }
  if (adapters.modules?.commerce) {
    throw new Error('commerce is registered by createWyattApplication');
  }
  if (adapters.modules?.projects) {
    throw new Error('projects is registered by createWyattApplication');
  }
  if (adapters.modules?.procurement) {
    throw new Error('procurement is registered by createWyattApplication');
  }
  if (adapters.modules?.finance) {
    throw new Error('finance is registered by createWyattApplication');
  }
  if (adapters.modules?.recruiting) {
    throw new Error('recruiting is registered by createWyattApplication');
  }
  if (adapters.modules?.timekeeping) {
    throw new Error('timekeeping is registered by createWyattApplication');
  }
  if (adapters.modules?.access) {
    throw new Error('access is registered by createWyattApplication');
  }
  if (adapters.modules?.workforce) {
    throw new Error('workforce is registered by createWyattApplication');
  }
  if (adapters.modules?.talent) {
    throw new Error('talent is registered by createWyattApplication');
  }
  if (adapters.modules?.workflow) {
    throw new Error('workflow is registered by createWyattApplication');
  }
  const { organizationBaseDomain, workspaceProfiles, ...wyattAdapters } = adapters;
  const organization = createOrganizationModule({ baseDomain: organizationBaseDomain });
  const recruiting = createRecruitingModule();
  const workflow = createWorkflowModule([PROJECT_PLAN_APPROVAL_ACTION, PROJECT_BUDGET_EXCEPTION_ACTION, PROJECT_RISK_DISPOSITION_ACTION, PROJECT_SCOPE_CHANGE_REVIEW_ACTION]);
  const workforce = createWorkforceModule();
  const procurement = createProcurementModule();
  const finance = createFinanceModule();
  const timekeeping = createTimekeepingModule();
  const talent = createTalentModule((context, workerPrincipalId, transaction) =>
    isCurrentReportingManager(context, workerPrincipalId, transaction as DatabaseTransaction));
  const workspaceAdministrator: WorkspaceAdministratorReader = {
    isInitialAdministrator: async (context, transaction) => {
      const result = await organization.operations.getWorkspace(context, {}, { context, transaction: transaction as DatabaseTransaction });
      return result.ok && (result.value as Workspace).isInitialAdministrator;
    },
  };
  const access = createAccessModule({
    workspaceRoles: {
      isInitialAdministrator: workspaceAdministrator.isInitialAdministrator,
      isLinkedEmployee: async (context, targetPrincipalId, transaction) => {
        const targetContext: ExecutionContext = {
          ...context,
          principal: { id: targetPrincipalId, kind: 'user', permissions: [] },
        };
        const profile = await workforce.operations.getOwnEmployeeProfile(
          targetContext, {}, { context: targetContext, transaction: transaction as DatabaseTransaction },
        );
        return profile.ok;
      },
    },
  });
  const invitationExpiry: ContractorInvitationExpiryReader = {
    getConfiguredExpiryDays: async (context, transaction) => {
      const result = await organization.operations.getContractorInvitationExpiry(context, {}, { context, transaction: transaction as DatabaseTransaction });
      if (result.ok) return (result.value as ContractorInvitationExpiry).expiryDays;
      if (result.error.code === 'not_found') return undefined;
      throw new Error(`Could not read contractor invitation expiry: ${result.error.code}`);
    },
  };
  return createWyatt({
    ...wyattAdapters,
    approvalGate: wyattAdapters.approvalGate ?? ((transaction, context, input) => getApprovalGate(transaction, context, input)),
    workflowApprovalRequest: wyattAdapters.workflowApprovalRequest ?? (async (transaction, context, input) => {
      const result = await createApprovalRequestForSubject(transaction, context, input);
      if (!result.ok) throw new Error(`Could not create workflow approval request: ${result.error.code}`);
    }),
    modules: {
      ...adapters.modules,
      organization,
      onboarding: createOnboardingModule({ workspaceAdministrator, invitationExpiry, workspaceProfiles }),
      access,
      recruiting,
      commerce: createCommerceModule(),
      projects: createProjectsModule(),
      procurement,
      finance,
      timekeeping,
      talent,
      workforce,
      workflow,
    },
  }) as WyattApplication;
}

export { CONTRACTOR_MEMBERSHIP_GRANT_PERMISSION };
export { RECRUITING_RECORD_PURGE_PERMISSION, RECRUITING_RETENTION_PURGE_JOB_NAME };

export function purgeRecruitingRecordFromRetentionWorker(
  context: ExecutionContext,
  input: { readonly recordType: RecruitingRecordType; readonly recordId: string; readonly jobId: string },
  transaction: unknown,
): Promise<Result<RecruitingRecordPurgeResult>> {
  const workerContext: ExecutionContext = {
    ...context,
    principal: { ...context.principal, permissions: [RECRUITING_RECORD_PURGE_PERMISSION] },
  };
  return createRecruitingModule().operations.purgeRecruitingRecord(workerContext, input, { transaction }) as Promise<Result<RecruitingRecordPurgeResult>>;
}

export function recordContractorMembershipFromInvitation(
  context: ExecutionContext,
  input: RecordContractorMembershipFromInvitationInput,
  transaction: unknown,
): Promise<Result<ContractorMembership>> {
  return createAccessModule().operations.recordContractorMembershipFromInvitation(context, input, { transaction });
}
export function applyWorkflowApprovalDecisionToWorkforce(
  context: ExecutionContext,
  input: ApplyWorkflowEmployeeProfileCorrectionDecisionInput,
  transaction: unknown,
): Promise<Result<unknown>> {
  const workerContext: ExecutionContext = {
    ...context,
    principal: {
      ...context.principal,
      permissions: [APPLY_WORKFLOW_PROFILE_CORRECTION_PERMISSION],
    },
  };
  return createWorkforceModule().operations.applyWorkflowEmployeeProfileCorrectionDecision(
    workerContext,
    input,
    { transaction, context: workerContext },
  );
}
export { PROJECT_PLAN_APPROVAL_ACTION };

export function applyWorkflowApprovalDecisionToProjects(
  context: ExecutionContext,
  input: ProjectPlanDecisionInput,
  transaction: unknown,
): Promise<Result<unknown>> {
  const workerContext: ExecutionContext = {
    ...context,
    principal: { ...context.principal, permissions: [APPLY_PROJECT_PLAN_WORKFLOW_DECISION] },
  };
  return applyProjectPlanDecisionInTransaction(workerContext, input, transaction);
}

export function applyWorkflowApprovalDecisionToFinance(
  context: ExecutionContext,
  input: DecideExpenseClaimWorkflowInput,
  transaction: unknown,
): Promise<Result<unknown>> {
  const workerContext: ExecutionContext = {
    ...context,
    principal: { ...context.principal, permissions: ['finance.expense.workflow.decide'] },
  };
  return createFinanceModule().operations.decideExpenseClaimWorkflow(workerContext, input, { transaction });
}


export function createWyatt(adapters: WyattAdapters): Wyatt {
  if (!adapters?.database) throw new Error('createWyatt requires a database adapter');

  const registered: Record<string, Record<string, PublicOperation>> = {};
  const bootstrapRegistered: Record<string, Record<string, PublicBootstrapOperation>> = {};

  for (const [moduleName, module] of Object.entries(adapters.modules ?? {})) {
    const operations: Record<string, PublicOperation> = {};
    for (const [operationName, operation] of Object.entries(module.operations)) {
      operations[operationName] = (context, input) =>
        withOrganization(adapters.database, context, (transaction) =>
          operation(context, input, createUnitOfWork(adapters, transaction, context)),
        );
    }
    registered[moduleName] = operations;

    const bootstrapOperations: Record<string, PublicBootstrapOperation> = {};
    for (const [operationName, operation] of Object.entries(module.bootstrapOperations ?? {})) {
      bootstrapOperations[operationName] = (principal, input) => {
        const context: ExecutionContext = {
          organizationId: randomUUID() as OrganizationId,
          principal,
          now: new Date(),
        };
        return withOrganization(adapters.database, context, (transaction) =>
          operation(context, input, createUnitOfWork(adapters, transaction, context)),
        );
      };
    }
    if (Object.keys(bootstrapOperations).length > 0) bootstrapRegistered[moduleName] = bootstrapOperations;
  }

  return {
    modules: registryProxy(registered, 'module'),
    bootstrap: registryProxy(bootstrapRegistered, 'bootstrap'),
  };
}

async function persistOutboxEvent(transaction: unknown, context: ExecutionContext, event: unknown): Promise<void> {
  if (!isOutboxEvent(event)) throw new TypeError('Domain event must include a valid id, aggregate, type, time, and payload');
  const payload = JSON.stringify(event.payload);
  await (transaction as DatabaseTransaction).execute(sql`
    INSERT INTO platform.outbox (organization_id, id, aggregate_id, event_id, event_type, payload, occurred_at)
    VALUES (
      ${context.organizationId}::uuid,
      ${event.id}::uuid,
      ${event.aggregateId}::uuid,
      ${event.id}::uuid,
      ${event.type},
      ${payload}::jsonb,
      ${event.occurredAt}
    )
  `);
}

function isOutboxEvent(value: unknown): value is {
  readonly id: string;
  readonly aggregateId: string;
  readonly type: string;
  readonly occurredAt: Date;
  readonly payload: unknown;
} {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const event = value as Record<string, unknown>;
  return typeof event.id === 'string'
    && typeof event.aggregateId === 'string'
    && typeof event.type === 'string'
    && event.occurredAt instanceof Date
    && Number.isFinite(event.occurredAt.getTime())
    && typeof event.payload === 'object'
    && event.payload !== null
    && !Array.isArray(event.payload);
}
function createUnitOfWork(adapters: WyattAdapters, transaction: unknown, context: ExecutionContext): UnitOfWork {
  return {
    transaction,
    context,
    ...(adapters.approvalGate
      ? { approvalGate: (input: unknown) => adapters.approvalGate!(transaction, context, input as ApprovalGateInput) }
      : {}),
    outbox: (event: unknown) => (adapters.outbox ?? persistOutboxEvent)(transaction, context, event),
    ...(adapters.workflowApprovalRequest
      ? { workflowApprovalRequest: (input: ApprovalGateInput) => adapters.workflowApprovalRequest!(transaction, context, input) }
      : {}),
  };
}

function registryProxy<T extends Record<string, Record<string, unknown>>>(registry: T, kind: 'module' | 'bootstrap'): T {
  return new Proxy(registry, {
    get(modules, moduleName: string | symbol) {
      if (typeof moduleName !== 'string' || !(moduleName in modules)) {
        throw new Error(`${kind === 'module' ? 'Module' : 'Bootstrap module'} is not registered: ${String(moduleName)}`);
      }
      return new Proxy(modules[moduleName]!, {
        get(operations, operationName: string | symbol) {
          if (typeof operationName !== 'string' || !(operationName in operations)) {
            throw new Error(`${kind === 'module' ? 'Operation' : 'Bootstrap operation'} is not registered: ${moduleName}.${String(operationName)}`);
          }
          return operations[operationName];
        },
      });
    },
  });
}
