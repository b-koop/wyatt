import { reportOwnOnboardingTaskBlocker, getOwnOnboardingTaskBlocker, listAssignedOnboardingTaskBlockers, respondToOnboardingTaskBlocker } from './application/employee-onboarding-task-blocker.ts';
import { PostgresEmployeeOnboardingTaskBlockerRepository } from './infrastructure/postgres-employee-onboarding-task-blocker-repository.ts';
export type { OnboardingTaskBlocker, ReportOnboardingTaskBlockerInput, RespondToOnboardingTaskBlockerInput } from './application/employee-onboarding-task-blocker.ts';
import { reportOwnEmployeeStartChange, getOwnEmployeeStartChangeReport, listAssignedEmployeeStartChangeReports } from './application/employee-start-change-report.ts';
import { PostgresEmployeeStartChangeReportRepository } from './infrastructure/postgres-employee-start-change-report-repository.ts';
export type { AssignedEmployeeStartChangeReport, EmployeeStartChangeReport, ReportEmployeeStartChangeInput } from './application/employee-start-change-report.ts';
import { submitOwnEmployeeI9SectionOne, getOwnEmployeeI9SectionOne } from './application/employee-i9-section-one.ts';
import { PostgresEmployeeI9SectionOneRepository } from './infrastructure/postgres-employee-i9-section-one-repository.ts';
export type { EmployeeI9SectionOneReceipt, SubmitEmployeeI9SectionOneInput } from './application/employee-i9-section-one.ts';
import { requestEmployeePayrollInformation, submitOwnEmployeePayrollInformation, getOwnEmployeePayrollInformationStatus, submitOwnEmployeePayrollInformationChange, getOwnEmployeePayrollInformationChangeReceipt } from './application/employee-payroll-information.ts';
import { PostgresEmployeePayrollInformationRepository } from './infrastructure/postgres-employee-payroll-information-repository.ts';
export type { EmployeePayrollInformationStatus, RequestEmployeePayrollInformationInput, SubmitEmployeePayrollInformationInput } from './application/employee-payroll-information.ts';
import { requestEmployeeEvidence, submitOwnEmployeeEvidence, getEmployeeEvidenceForReview, listAssignedEmployeeEvidence, reviewEmployeeEvidence } from './application/employee-evidence.ts';
import { PostgresEmployeeEvidenceRepository } from './infrastructure/postgres-employee-evidence-repository.ts';
export type { AssignedEmployeeEvidence, EmployeeEvidenceReview, RequestEmployeeEvidenceInput, ReviewEmployeeEvidenceInput, SubmitEmployeeEvidenceInput } from './application/employee-evidence.ts';
import { recordContractorStartChangeAgreement, reportOwnContractorStartChange } from './application/contractor-onboarding-start-change.ts';
import { PostgresContractorOnboardingStartChangeRepository } from './infrastructure/postgres-contractor-onboarding-start-change-repository.ts';
export type { RecordContractorStartChangeInput, ReportContractorStartChangeInput, ContractorStartChangeFollowup } from './application/contractor-onboarding-start-change.ts';
import { getOnboardingTriggerOversight, suspendOnboardingTriggerOversight, restoreOnboardingTriggerOversight, configureOnboardingTrigger, evaluateOnboardingTrigger } from './application/onboarding-trigger-condition.ts';
import { PostgresOnboardingTriggerConditionRepository } from './infrastructure/postgres-onboarding-trigger-condition-repository.ts';
export type { OnboardingTriggerOversight, OnboardingTriggerConditionInput, SuspendOnboardingTriggerInput, ConfigureOnboardingTriggerInput, EvaluateOnboardingTriggerInput, OnboardingTriggerMatch } from './application/onboarding-trigger-condition.ts';
import { configureStartDateReminder, getStartDateReminderDraft } from './application/start-date-reminder-draft.ts';
import { PostgresStartDateReminderDraftRepository } from './infrastructure/postgres-start-date-reminder-draft-repository.ts';
export type { ConfigureStartDateReminderInput, StartDateReminderDraft } from './application/start-date-reminder-draft.ts';
import { completeOwnEmployeeOnboardingAction, getOwnEmployeeOnboardingProgress, getEmployeeOnboardingStatusReport, sendEmployeeOnboardingReminder, listOwnEmployeeOnboardingReminders, recordEmployeeOnboardingProgress, getEmployeeOnboardingProgress, submitEmployeeOnboardingFulfillment, getEmployeeOnboardingFulfillment, approveEmployeeOnboardingStartChange, recordEmployeeOnboardingStartChange, getOwnEmployeeOnboardingInstructions, prepareEmployeeOnboarding } from './application/employee-onboarding-plan.ts';
import { PostgresEmployeeOnboardingPlanRepository } from './infrastructure/postgres-employee-onboarding-plan-repository.ts';
export type { EmployeeOnboardingStatusReport, SendEmployeeOnboardingReminderInput, EmployeeOnboardingReminder, RecordEmployeeOnboardingProgressInput, EmployeeOnboardingProgress, SubmitEmployeeOnboardingFulfillmentInput, EmployeeOnboardingFulfillment, ApproveEmployeeOnboardingStartChangeInput, EmployeeOnboardingStartChange, EmployeeOnboardingInstructions, PrepareEmployeeOnboardingInput } from './application/employee-onboarding-plan.ts';
import { err, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { DatabaseTransaction } from '@wyatt/db';
import { recordContractingBusinessIdentity } from './application/record-contracting-business-identity.ts';
import type { ContractorInvitationExpiryReader, WorkspaceAdministratorReader } from './application/ports.ts';
import { PostgresContractorInvitationRepository } from './infrastructure/postgres-contractor-invitation-repository.ts';
import { PostgresContractingBusinessIdentityRepository } from './infrastructure/postgres-contracting-business-identity-repository.ts';
import { issueContractorInvitation } from './application/issue-contractor-invitation.ts';
import { resendContractorInvitation } from './application/resend-contractor-invitation.ts';
import { redeemContractorInvitation } from './application/redeem-contractor-invitation.ts';
import { PREPARE_CONTRACTOR_ONBOARDING_PERMISSION, prepareContractorOnboarding } from './application/prepare-contractor-onboarding.ts';
import { getFormI9Review, recordFormI9Review } from './application/form-i9-review.ts';
import { PostgresEmployeeI9ReviewRepository } from './infrastructure/postgres-employee-i9-review-repository.ts';
import { startContractorOnboarding, START_CONTRACTOR_ONBOARDING_PERMISSION } from './application/start-contractor-onboarding.ts';
import { listOwnContractorOnboardings } from './application/list-own-contractor-onboardings.ts';
import { PostgresContractorOnboardingRepository } from './infrastructure/postgres-contractor-onboarding-repository.ts';
import { assignContractorDocumentReview, getOwnContractorDocumentReview, listOwnContractorDocumentReviews, ASSIGN_CONTRACTOR_DOCUMENT_REVIEW_PERMISSION } from './application/contractor-engagement-document-review.ts';
import { PostgresContractorEngagementDocumentReviewRepository } from './infrastructure/postgres-contractor-engagement-document-review-repository.ts';
import type { ContractorOnboardingTask } from './contracts.ts';
export { START_CONTRACTOR_ONBOARDING_PERMISSION };
export { ASSIGN_CONTRACTOR_DOCUMENT_REVIEW_PERMISSION };
export type { AssignContractorDocumentReviewInput, ContractorDocumentReview } from './application/contractor-engagement-document-review.ts';
export type { ContractorOnboarding, ContractorOnboardingRecord, ContractorOnboardingTask, OwnContractorOnboardingSummary, StartContractorOnboardingInput } from './contracts.ts';
export { PREPARE_CONTRACTOR_ONBOARDING_PERMISSION, prepareContractorOnboarding };
export { READ_EMPLOYEE_I9_REVIEW_PERMISSION, RECORD_EMPLOYEE_I9_REVIEW_PERMISSION } from './contracts.ts';
export type {
  ContractorInvitation,
  ContractorInvitationIssuedEvent,
  ContractorInvitationRedeemedEvent,
  ContractorInvitationRedemption,
  IssueContractorInvitationInput,
  ContractingBusinessIdentity,
  RecordContractingBusinessIdentityInput,
} from './contracts.ts';
export type {
  EmployeeI9ReviewStatus,
  GetEmployeeI9ReviewInput,
  RecordEmployeeI9ReviewInput,
  RecordEmployeeI9ReviewOutput,
} from './contracts.ts';
export type { ContractorInvitationExpiryReader, WorkspaceAdministratorReader } from './application/ports.ts';
export interface SensitiveInformationRequirement {
  readonly field: string;
  readonly explanation: string;
}

export interface WorkspaceProfile {
  readonly name: string;
  readonly country: string;
  readonly contractorSignupApproved: boolean;
  readonly enabledServiceRequiredInformation: readonly SensitiveInformationRequirement[];
  readonly onboardingTasks: readonly ContractorOnboardingTask[];
}

export interface WorkspaceProfileReader {
  getForOrganization(context: ExecutionContext): Promise<Result<WorkspaceProfile>>;
}

export interface OnboardingModuleOptions {
  readonly workspaceProfiles?: WorkspaceProfileReader;
  readonly workspaceAdministrator: WorkspaceAdministratorReader;
  readonly invitationExpiry?: ContractorInvitationExpiryReader;
}
export interface ContractorOnboardingPreparation {
  readonly businessIdentityConfirmation: {
    readonly legalName: { readonly suggestedValue: string; readonly confirmationRequired: true; readonly canUseWorkspaceName: true; readonly explanationCode: 'contracting-business-identity' };
    readonly legalAddress: { readonly confirmationRequired: true; readonly explanationCode: 'contracting-business-identity' };
  };
  readonly additionalSensitiveInformation: readonly SensitiveInformationRequirement[];
}

export function createOnboardingModule(options: OnboardingModuleOptions) {
  return {
    operations: {
      requestEmployeePayrollInformation: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        requestEmployeePayrollInformation(context, input, new PostgresEmployeePayrollInformationRepository(uow.transaction as DatabaseTransaction)),
      submitOwnEmployeePayrollInformation: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        submitOwnEmployeePayrollInformation(context, input, new PostgresEmployeePayrollInformationRepository(uow.transaction as DatabaseTransaction)),
      getOwnEmployeePayrollInformationStatus: async (context: ExecutionContext, _input: unknown, uow: { readonly transaction: unknown }) =>
        getOwnEmployeePayrollInformationStatus(context, new PostgresEmployeePayrollInformationRepository(uow.transaction as DatabaseTransaction)),
      submitOwnEmployeePayrollInformationChange: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        submitOwnEmployeePayrollInformationChange(context, input, new PostgresEmployeePayrollInformationRepository(uow.transaction as DatabaseTransaction)),
      getOwnEmployeePayrollInformationChangeReceipt: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getOwnEmployeePayrollInformationChangeReceipt(context, input, new PostgresEmployeePayrollInformationRepository(uow.transaction as DatabaseTransaction)),
      requestEmployeeEvidence: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        requestEmployeeEvidence(context, input, new PostgresEmployeeEvidenceRepository(uow.transaction as DatabaseTransaction)),
      submitOwnEmployeeEvidence: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        submitOwnEmployeeEvidence(context, input, new PostgresEmployeeEvidenceRepository(uow.transaction as DatabaseTransaction)),
      getEmployeeEvidenceForReview: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getEmployeeEvidenceForReview(context, input, new PostgresEmployeeEvidenceRepository(uow.transaction as DatabaseTransaction)),
      listAssignedEmployeeEvidence: async (context: ExecutionContext, _input: unknown, uow: { readonly transaction: unknown }) =>
        listAssignedEmployeeEvidence(context, new PostgresEmployeeEvidenceRepository(uow.transaction as DatabaseTransaction)),
      reviewEmployeeEvidence: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        reviewEmployeeEvidence(context, input, new PostgresEmployeeEvidenceRepository(uow.transaction as DatabaseTransaction)),

      recordContractorStartChangeAgreement: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        recordContractorStartChangeAgreement(context, input, new PostgresContractorOnboardingStartChangeRepository(uow.transaction as DatabaseTransaction)),
      reportOwnContractorStartChange: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        reportOwnContractorStartChange(context, input, new PostgresContractorOnboardingStartChangeRepository(uow.transaction as DatabaseTransaction)),
      getOnboardingTriggerOversight: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getOnboardingTriggerOversight(context, input, new PostgresOnboardingTriggerConditionRepository(uow.transaction as DatabaseTransaction)),
      suspendOnboardingTriggerOversight: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        suspendOnboardingTriggerOversight(context, input, new PostgresOnboardingTriggerConditionRepository(uow.transaction as DatabaseTransaction)),
      restoreOnboardingTriggerOversight: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        restoreOnboardingTriggerOversight(context, input, new PostgresOnboardingTriggerConditionRepository(uow.transaction as DatabaseTransaction)),
      configureOnboardingTrigger: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        configureOnboardingTrigger(context, input, new PostgresOnboardingTriggerConditionRepository(uow.transaction as DatabaseTransaction)),
      evaluateOnboardingTrigger: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        evaluateOnboardingTrigger(context, input, new PostgresOnboardingTriggerConditionRepository(uow.transaction as DatabaseTransaction)),
      configureStartDateReminder: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        configureStartDateReminder(context, input, new PostgresStartDateReminderDraftRepository(uow.transaction as DatabaseTransaction)),
      getStartDateReminderDraft: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getStartDateReminderDraft(context, input, new PostgresStartDateReminderDraftRepository(uow.transaction as DatabaseTransaction)),
      reportOwnOnboardingTaskBlocker: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        reportOwnOnboardingTaskBlocker(context, input, new PostgresEmployeeOnboardingTaskBlockerRepository(uow.transaction as DatabaseTransaction)),
      getOwnOnboardingTaskBlocker: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getOwnOnboardingTaskBlocker(context, input, new PostgresEmployeeOnboardingTaskBlockerRepository(uow.transaction as DatabaseTransaction)),
      listAssignedOnboardingTaskBlockers: async (context: ExecutionContext, _input: unknown, uow: { readonly transaction: unknown }) =>
        listAssignedOnboardingTaskBlockers(context, new PostgresEmployeeOnboardingTaskBlockerRepository(uow.transaction as DatabaseTransaction)),
      respondToOnboardingTaskBlocker: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        respondToOnboardingTaskBlocker(context, input, new PostgresEmployeeOnboardingTaskBlockerRepository(uow.transaction as DatabaseTransaction)),
      reportOwnEmployeeStartChange: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        reportOwnEmployeeStartChange(context, input, new PostgresEmployeeStartChangeReportRepository(uow.transaction as DatabaseTransaction)),
      getOwnEmployeeStartChangeReport: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getOwnEmployeeStartChangeReport(context, input, new PostgresEmployeeStartChangeReportRepository(uow.transaction as DatabaseTransaction)),
      listAssignedEmployeeStartChangeReports: async (context: ExecutionContext, _input: unknown, uow: { readonly transaction: unknown }) =>
        listAssignedEmployeeStartChangeReports(context, new PostgresEmployeeStartChangeReportRepository(uow.transaction as DatabaseTransaction)),
      approveEmployeeOnboardingStartChange: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        approveEmployeeOnboardingStartChange(context, input, new PostgresEmployeeOnboardingPlanRepository(uow.transaction as DatabaseTransaction)),
      recordEmployeeOnboardingStartChange: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        recordEmployeeOnboardingStartChange(context, input, new PostgresEmployeeOnboardingPlanRepository(uow.transaction as DatabaseTransaction)),
      submitEmployeeOnboardingFulfillment: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        submitEmployeeOnboardingFulfillment(context, input, new PostgresEmployeeOnboardingPlanRepository(uow.transaction as DatabaseTransaction)),
      getEmployeeOnboardingFulfillment: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getEmployeeOnboardingFulfillment(context, input, new PostgresEmployeeOnboardingPlanRepository(uow.transaction as DatabaseTransaction)),
      completeOwnEmployeeOnboardingAction: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        completeOwnEmployeeOnboardingAction(context, input, new PostgresEmployeeOnboardingPlanRepository(uow.transaction as DatabaseTransaction)),
      getOwnEmployeeOnboardingProgress: async (context: ExecutionContext, _input: unknown, uow: { readonly transaction: unknown }) =>
        getOwnEmployeeOnboardingProgress(context, new PostgresEmployeeOnboardingPlanRepository(uow.transaction as DatabaseTransaction)),
      recordEmployeeOnboardingProgress: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        recordEmployeeOnboardingProgress(context, input, new PostgresEmployeeOnboardingPlanRepository(uow.transaction as DatabaseTransaction)),
      getEmployeeOnboardingProgress: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getEmployeeOnboardingProgress(context, input, new PostgresEmployeeOnboardingPlanRepository(uow.transaction as DatabaseTransaction)),
      sendEmployeeOnboardingReminder: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        sendEmployeeOnboardingReminder(context, input, new PostgresEmployeeOnboardingPlanRepository(uow.transaction as DatabaseTransaction)),
      listOwnEmployeeOnboardingReminders: async (context: ExecutionContext, _input: unknown, uow: { readonly transaction: unknown }) =>
        listOwnEmployeeOnboardingReminders(context, new PostgresEmployeeOnboardingPlanRepository(uow.transaction as DatabaseTransaction)),
      getEmployeeOnboardingStatusReport: async (context: ExecutionContext, _input: unknown, uow: { readonly transaction: unknown }) =>
        getEmployeeOnboardingStatusReport(context, new PostgresEmployeeOnboardingPlanRepository(uow.transaction as DatabaseTransaction)),
      prepareEmployeeOnboarding: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        prepareEmployeeOnboarding(context, input, new PostgresEmployeeOnboardingPlanRepository(uow.transaction as DatabaseTransaction)),
      getOwnEmployeeOnboardingInstructions: async (context: ExecutionContext, _input: unknown, uow: { readonly transaction: unknown }) =>
        getOwnEmployeeOnboardingInstructions(context, new PostgresEmployeeOnboardingPlanRepository(uow.transaction as DatabaseTransaction)),
      prepareContractorOnboarding: async (context: ExecutionContext, input: unknown) => {
        if (!options.workspaceProfiles) return err({ code: 'not_found' });
        if (typeof input !== 'object' || input === null || Array.isArray(input) || Object.keys(input).length !== 0) return err({ code: 'invalid_input' });
        return prepareContractorOnboarding(context, options.workspaceProfiles);
      },
      recordContractingBusinessIdentity: async (
        context: ExecutionContext,
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => recordContractingBusinessIdentity(
        context,
        input,
        uow.transaction,
        new PostgresContractingBusinessIdentityRepository(uow.transaction as DatabaseTransaction),
        options.workspaceAdministrator,
      ),
      startContractorOnboarding: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) => {
        return startContractorOnboarding(context, input, new PostgresContractorOnboardingRepository(uow.transaction as DatabaseTransaction), {
          getForOrganization: async (profileContext) => {
            if (!options.workspaceProfiles) return err({ code: 'not_found' });
            const profile = await options.workspaceProfiles.getForOrganization(profileContext);
            return profile.ok ? { ok: true, value: profile.value.onboardingTasks } : profile;
          },
        });
      },
      listOwnContractorOnboardings: async (context: ExecutionContext, _input: unknown, uow: { readonly transaction: unknown }) =>
        listOwnContractorOnboardings(context, new PostgresContractorOnboardingRepository(uow.transaction as DatabaseTransaction)),
      assignContractorDocumentReview: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        assignContractorDocumentReview(context, input, new PostgresContractorEngagementDocumentReviewRepository(uow.transaction as DatabaseTransaction)),
      listOwnContractorDocumentReviews: async (context: ExecutionContext, _input: unknown, uow: { readonly transaction: unknown }) =>
        listOwnContractorDocumentReviews(context, new PostgresContractorEngagementDocumentReviewRepository(uow.transaction as DatabaseTransaction)),
      getOwnContractorDocumentReview: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getOwnContractorDocumentReview(context, input, new PostgresContractorEngagementDocumentReviewRepository(uow.transaction as DatabaseTransaction)),
      issueContractorInvitation: async (context: ExecutionContext, input: unknown, uow: {
        readonly transaction: unknown;
        readonly outbox?: (event: unknown) => Promise<void>;
      }) => {
        if (!options.invitationExpiry || !uow.outbox) return err({ code: 'not_registered' });
        return issueContractorInvitation(context, input, {
          transaction: uow.transaction,
          repository: new PostgresContractorInvitationRepository(uow.transaction as DatabaseTransaction),
          workspaceAdministrator: options.workspaceAdministrator,
          invitationExpiry: options.invitationExpiry,
          eventPublisher: { publish: (event) => uow.outbox!(event) },
        });
      },
      resendContractorInvitation: async (context: ExecutionContext, input: unknown, uow: {
        readonly transaction: unknown;
        readonly outbox?: (event: unknown) => Promise<void>;
      }) => {
        if (!uow.outbox || typeof input !== 'object' || input === null || Array.isArray(input)) return err({ code: 'invalid_input' });
        const record = input as Record<string, unknown>;
        if (Object.keys(record).length !== 1 || typeof record.invitationId !== 'string') return err({ code: 'invalid_input' });
        return resendContractorInvitation(context, record.invitationId, {
          transaction: uow.transaction,
          repository: new PostgresContractorInvitationRepository(uow.transaction as DatabaseTransaction),
          workspaceAdministrator: options.workspaceAdministrator,
          eventPublisher: { publish: (event) => uow.outbox!(event) },
        });
      },

      redeemContractorInvitation: async (context: ExecutionContext, input: unknown, uow: {
        readonly transaction: unknown;
        readonly outbox?: (event: unknown) => Promise<void>;
      }) => {
        if (!uow.outbox) return err({ code: 'not_registered' });
        return redeemContractorInvitation(context, input, {
          repository: new PostgresContractorInvitationRepository(uow.transaction as DatabaseTransaction),
          eventPublisher: { publish: (event) => uow.outbox!(event) },
        });
      },
      submitOwnEmployeeI9SectionOne: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        submitOwnEmployeeI9SectionOne(context, input, new PostgresEmployeeI9SectionOneRepository(uow.transaction as DatabaseTransaction)),
      getOwnEmployeeI9SectionOne: async (context: ExecutionContext, _input: unknown, uow: { readonly transaction: unknown }) =>
        getOwnEmployeeI9SectionOne(context, new PostgresEmployeeI9SectionOneRepository(uow.transaction as DatabaseTransaction)),
      recordFormI9Review: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        recordFormI9Review(context, input, new PostgresEmployeeI9ReviewRepository(uow.transaction as DatabaseTransaction)),
      getFormI9Review: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getFormI9Review(context, input, new PostgresEmployeeI9ReviewRepository(uow.transaction as DatabaseTransaction)),
    },
  };
}
