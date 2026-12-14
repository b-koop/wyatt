import { financeMigrations } from '@wyatt/finance/migrations';
import { talentMigrations } from '@wyatt/talent/migrations';
import { onboardingMigrations } from '@wyatt/onboarding/migrations';
import { accessMigrations } from '@wyatt/access/migrations';
import type { ResolveRoutinePolicyQuestionInput } from '@wyatt/workflow';
import { BUSINESS_REQUEST_APPROVAL_ACTION, CONTRACTOR_AGREEMENT_SEND_APPROVAL_ACTION } from '@wyatt/workflow';
import { randomUUID } from 'node:crypto';
import { createDatabase, processClaimedWork, withOrganization, type ClaimedWork, type Database } from '@wyatt/db';
import { migrate, migrateModule } from '@wyatt/db/migrate';
import { createWyattApplication, type Wyatt } from '@wyatt/service';
import type { ExecutionContext, Result } from '@wyatt/kernel';
import { workflowMigrations } from '@wyatt/workflow/migrations';
import type { ReviewEmployeeWrittenParticularsInput, ReportEmployeeAgreementSignatureFailureInput, RecordEmployeeAgreementDraftInput, CompareContractorAgreementAmendmentsInput, ProposeContractorAgreementAmendmentInput, RecordContractorAgreementDraftInput, ScheduleAgreementRetentionInput, RecordAgreementDocumentInput, ProposeAgreementTerminationInput, RecordAgreementTermInput, ReviewAgreementRenewalInput, ProposeEmployeeAgreementCorrectionInput, RecordEmployeeAgreementProgressInput, ReviewHealthContinuationInput } from '@wyatt/workforce';
import { workforceMigrations } from '@wyatt/workforce/migrations';
import { organizationMigrations } from '@wyatt/organization/migrations';
import { handlers } from '../../apps/worker/src/handlers.js';

const CREATE_STRUCTURE_PERMISSION = 'workforce.organization_structure.create';
const CREATE_EMPLOYEE_PROFILE_PERMISSION = 'workforce.employee_profile.create';

const LINK_EMPLOYEE_PROFILE_ACCOUNT_PERMISSION = 'workforce.employee_profile.account_link';
const CREATE_CONTRACTOR_PROFILE_PERMISSION = 'workforce.contractor_profile.create';
const REVIEW_CONTRACTOR_CLASSIFICATION_PERMISSION = 'workforce.contractor_classification.review';
const UPDATE_EMPLOYEE_ASSIGNMENT_PERMISSION = 'workforce.employee_profile.assignment.update';
const READ_EMPLOYEE_ASSIGNMENT_HISTORY_PERMISSION = 'workforce.employee_profile.assignment_history.read';
const CORRECT_EMPLOYEE_PROFILE_PERMISSION = 'workforce.employee_profile.correct';
const READ_EMPLOYEE_PROFILE_CORRECTION_HISTORY_PERMISSION = 'workforce.employee_profile.correction_history.read';
const REVIEW_EMPLOYEE_RECORD_RETENTION_PERMISSION = 'workforce.employee_record.retention_review';
const SUBMIT_EMPLOYEE_PROFILE_CONFLICT_PERMISSION = 'workforce.employee_profile.conflict.submit';
const READ_EMPLOYEE_PROFILE_CONFLICT_PERMISSION = 'workforce.employee_profile.conflict.read';
const SCHEDULE_FUTURE_EMPLOYEE_ASSIGNMENT_PERMISSION = 'workforce.employee_profile.future_assignment.schedule';
const READ_FUTURE_EMPLOYEE_ASSIGNMENTS_PERMISSION = 'workforce.employee_profile.future_assignment.read';
const RECORD_EMPLOYEE_STATUS_CHANGE_PERMISSION = 'workforce.employee_profile.status.update';
const READ_EMPLOYEE_STATUS_HISTORY_PERMISSION = 'workforce.employee_profile.status_history.read';
export class WorkforceScenario {
  readonly organizationUnitName = 'People Operations';
  readonly positionName = 'People Operations Lead';
  readonly organizationUnitOwner = 'Morgan Lee';
  readonly positionOwner = 'Riley Chen';
  readonly employeeProfileDetails = {
    personId: randomUUID(),
    role: 'People Operations Manager',
    managerId: randomUUID(),
    workLocation: 'Toronto, Ontario',
    engagementCategory: 'employee',
    occupation: 'Human Resources Specialist',
    jobTitle: 'Workforce Operations Lead',
  };
  readonly contractorProfileDetails = {
    personId: randomUUID(),
    workDetails: 'Deliver payroll migration',
    occupation: 'Payroll systems consultant',
  };
  readonly assignmentChange = {
    managerId: randomUUID(),
    workLocation: 'Vancouver, British Columbia',
  };
  readonly futureAssignmentChange = {
    effectiveDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    managerId: randomUUID(),
    workLocation: 'Vancouver, British Columbia',
  };
  readonly correctionDetails = {
    decisionDate: '2026-02-15',
    correctedProfile: {
      personId: randomUUID(),
      role: this.employeeProfileDetails.role,
      managerId: this.employeeProfileDetails.managerId,
      workLocation: 'Calgary, Alberta',
      engagementCategory: this.employeeProfileDetails.engagementCategory,
      occupation: 'Human Resources Consultant',
      jobTitle: this.employeeProfileDetails.jobTitle,
    },
  };
  readonly employeeCorrectionRequestDetails = {
    field: 'occupation' as const,
    proposedValue: 'Human Resources Consultant',
  };
  readonly conflictingDetails = {
    existingValues: {
      managerId: this.employeeProfileDetails.managerId,
      workLocation: this.employeeProfileDetails.workLocation,
    },
    existingSource: 'Approved organization record',
    proposedValues: {
      managerId: randomUUID(),
      workLocation: 'Vancouver, British Columbia',
    },
    proposedSource: 'Worker-submitted change',
  };
  private ownerDatabase?: Database;
  private database?: Database;
  private wyatt?: Wyatt;
  private context?: ExecutionContext;
  private commandResult?: Result<unknown>;
  private contractorProfileCommandResult?: Result<unknown>;
  private contractorProfileValue?: { readonly id: string };
  private employeeProfileValue?: { readonly id: string };
  private targetEmployeePrincipalId?: ExecutionContext['principal']['id'];
  private employeeAccountLinkCommandResult?: Result<unknown>;
  private employeeOwnProfileCommandResult?: Result<unknown>;
  private employeeRecordOwnerContext?: ExecutionContext;
  private ownProfileCorrectionRequestCommandResult?: Result<unknown>;
  private employeeCorrectionDecisionCommandResult?: Result<unknown>;
  private employeeCorrectionOutcomeCommandResult?: Result<unknown>;
  private restrictedEmployeeProfileCommandResult?: Result<unknown>;
  private assignmentUpdateCommandResult?: Result<unknown>;
  readonly retentionReviewInput = {
    reviewDate: '2026-01-01',
    retentionBasis: 'Organization policy HR-7, supplied by the records owner',
    reviewOutcome: 'Retain; this review does not authorize deletion',
  };
  private retentionReviewCommandResult?: Result<unknown>;
  private correctionCommandResult?: Result<unknown>;
  private profileConflictId?: string;
  private conflictingDetailsCommandResult?: Result<unknown>;
  private duplicateProfileCreationAttempt?: Result<unknown>;
  readonly workerStatusChange = {
    status: 'ended' as const,
    effectiveDate: '2026-02-01',
  };
  private workerStatusChangeCommandResult?: Result<unknown>;

  readonly businessRequest = {
    requestReference: 'WORKFLOW-201',
    businessArea: 'Workplace Operations',
    description: 'Request a replacement access badge for the North Plant',
    supportingInformation: 'The current badge stopped working at the North Plant entrance',
  };
  readonly businessRequestNextStepOwner = 'Workplace Operations Intake';
  private businessRequestId?: string;

  async setUpBusinessRequestRoute() {
    await this.confirmOrganizationDetails();
    await this.configureBusinessRequestRoute(this.businessRequest.businessArea, this.businessRequestNextStepOwner);
  }

  async configureBusinessRequestRoute(businessArea: string, nextStepOwner: string) {
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected an organization for the request route');
    const configured = await wyatt.modules.workflow.configureBusinessRequestRoute({
      ...context,
      principal: {
        id: randomUUID() as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: ['workflow.business_request.route.configure'],
      },
    }, { businessArea, nextStepOwner });
    if (!configured.ok) throw new Error('Expected a configured business request route');
  }

  async submitBusinessRequest(overrides: Partial<typeof this.businessRequest> = {}) {
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected a worker with a business request');
    const result = await wyatt.modules.workflow.submitBusinessRequest({
      ...context,
      principal: { ...context.principal, permissions: ['workflow.business_request.submit.own'] },
    }, { ...this.businessRequest, ...overrides });
    if (result.ok) this.businessRequestId = result.value;
    return result;
  }

  async resolveRoutinePolicyQuestion(input: ResolveRoutinePolicyQuestionInput, authorized = true) {
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected a workplace policy question handler');
    return wyatt.modules.workflow.resolveRoutinePolicyQuestion({
      ...context,
      principal: {
        ...context.principal,
        id: this.businessApproverId,
        permissions: authorized ? ['workflow.routine_policy_question.triage'] : [],
      },
    }, input);
  }

  async readRoutinePolicyQuestionForTriage(access: 'authorized' | 'unauthorized' | 'other_organization' = 'authorized') {
    const { wyatt, context, businessRequestId: requestId } = this;
    if (!wyatt || !context || !requestId) throw new Error('Expected a submitted policy question');
    return wyatt.modules.workflow.getRoutinePolicyQuestionForTriage({
      ...context,
      organizationId: access === 'other_organization' ? randomUUID() as ExecutionContext['organizationId'] : context.organizationId,
      principal: {
        ...context.principal,
        id: this.businessApproverId,
        permissions: access === 'unauthorized' ? [] : ['workflow.routine_policy_question.triage'],
      },
    }, { requestId });
  }

  readonly restrictedBusinessInformation = 'Internal-only facility review reference SECURITY-123';
  limitedBusinessRequest?: Result<unknown>;

  async setUpRestrictedBusinessRequest() {
    await this.setUpBusinessRequestRoute();
    const submitted = await this.submitBusinessRequest();
    if (!submitted.ok) throw new Error('Expected a submitted request for restricted information');
    await this.recordRestrictedBusinessInformation();
  }

  private async recordRestrictedBusinessInformation() {
    const { wyatt, context, businessRequestId } = this;
    if (!wyatt || !context || !businessRequestId) throw new Error('Expected a submitted request for restricted information');
    const recorded = await wyatt.modules.workflow.recordRestrictedBusinessRequestInformation({
      ...context,
      principal: {
        id: randomUUID() as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: ['workflow.business_request.restricted.record'],
      },
    }, { requestId: businessRequestId, information: this.restrictedBusinessInformation });
    if (!recorded.ok) throw new Error('Expected restricted supporting information to be recorded');
  }

  restrictedBusinessReview?: Result<unknown>;

  async setUpRestrictedBusinessApproval() {
    await this.setUpAwaitingBusinessDecision();
    await this.recordRestrictedBusinessInformation();
  }

  async changeRestrictedReviewAccess(action: 'grant' | 'revoke') {
    const { wyatt, context, businessRequestId } = this;
    if (!wyatt || !context || !businessRequestId) throw new Error('Expected an assigned business approval');
    return wyatt.modules.workflow.manageRestrictedBusinessReview({
      ...context,
      principal: {
        id: randomUUID() as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: ['workflow.business_request.restricted.manage'],
      },
    }, { requestId: businessRequestId, approverPrincipalId: this.businessApproverId, action });
  }

  async readRestrictedBusinessReview(assigned = true) {
    const { wyatt, context, businessRequestId } = this;
    if (!wyatt || !context || !businessRequestId) throw new Error('Expected an assigned business approval');
    return wyatt.modules.workflow.getRestrictedBusinessReview({
      ...context,
      principal: {
        ...context.principal,
        id: assigned ? this.businessApproverId : randomUUID() as ExecutionContext['principal']['id'],
        permissions: ['workflow.approval.decide'],
      },
    }, { requestId: businessRequestId });
  }

  async readBusinessRequest(owner = true, includeRestricted = false, businessRequestId = this.businessRequestId) {
    const { wyatt, context } = this;
    if (!wyatt || !context || !businessRequestId) throw new Error('Expected a submitted business request');
    return wyatt.modules.workflow.getOwnBusinessRequest({
      ...context,
      principal: {
        ...context.principal,
        id: owner ? context.principal.id : randomUUID() as ExecutionContext['principal']['id'],
        permissions: [
          'workflow.business_request.read.own',
          ...(includeRestricted ? ['workflow.business_request.restricted.read.own'] : []),
        ],
      },
    }, { requestId: businessRequestId });
  }

  private businessApprovalId?: string;
  private readonly businessApproverId = randomUUID() as ExecutionContext['principal']['id'];
  readonly businessInformationQuestion = 'Which entrance should the replacement badge open?';

  async setUpAwaitingBusinessDecision() {
    await this.setUpBusinessRequestRoute();
    await this.configureBusinessRequestApproval();
    await this.submitBusinessRequestForApproval();
  }

  async configureBusinessRequestApproval() {
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected a requester organization');
    const policyAdmin = {
      ...context,
      principal: {
        id: randomUUID() as ExecutionContext['principal']['id'],
        kind: 'user' as const,
        permissions: ['organization.approval-policy.manage'],
      },
    };
    const group = await wyatt.modules.workflow.configureApprovalGroup(policyAdmin, {
      name: 'Business request reviewers',
      approverPrincipalIds: [this.businessApproverId],
    });
    if (!group.ok) throw new Error('Expected an approval group');
    const policy = await wyatt.modules.workflow.configureApprovalPolicy(policyAdmin, {
      action: BUSINESS_REQUEST_APPROVAL_ACTION, expression: { groupId: group.value.id, mode: 'allOf' },
    });
    if (!policy.ok) throw new Error('Expected the business request approval policy');
  }

  async submitBusinessRequestForApproval(requestReference = this.businessRequest.requestReference) {
    const submitted = await this.submitBusinessRequest({ requestReference });
    if (!submitted.ok) throw new Error('Expected a business request awaiting review');
    await this.requestBusinessRequestApproval(submitted.value);
    return submitted.value;
  }

  async requestBusinessRequestApproval(requestId: string) {
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected a requester organization');
    const approval = await wyatt.modules.workflow.requestApproval({
      ...context,
      principal: { ...context.principal, permissions: ['workflow.approval.request'] },
    }, { action: BUSINESS_REQUEST_APPROVAL_ACTION, subjectId: requestId });
    if (!approval.ok || !approval.value[0]) throw new Error('Expected an assigned approval request');
    this.businessApprovalId = approval.value[0].requestId;
  }

  async requestBusinessInformation(assigned = true, question = this.businessInformationQuestion) {
    const { wyatt, context, businessRequestId } = this;
    if (!wyatt || !context || !businessRequestId) throw new Error('Expected the business request');
    return wyatt.modules.workflow.requestBusinessInformation({
      ...context,
      principal: {
        ...context.principal,
        id: assigned ? this.businessApproverId : randomUUID() as ExecutionContext['principal']['id'],
        permissions: ['workflow.approval.decide'],
      },
    }, { requestId: businessRequestId, question });
  }

  async supplyBusinessInformation(owner = true) {
    const { wyatt, context, businessRequestId } = this;
    if (!wyatt || !context || !businessRequestId) throw new Error('Expected the business request');
    return wyatt.modules.workflow.supplyBusinessInformation({
      ...context,
      principal: {
        ...context.principal,
        id: owner ? context.principal.id : randomUUID() as ExecutionContext['principal']['id'],
        permissions: ['workflow.business_request.submit.own'],
      },
    }, { requestId: businessRequestId, response: 'The North Plant entrance' });
  }

  async decideBusinessApproval() {
    const { wyatt, context, businessApprovalId } = this;
    if (!wyatt || !context || !businessApprovalId) throw new Error('Expected the pending business approval');
    return wyatt.modules.workflow.decideApprovalRequest({
      ...context,
      principal: { ...context.principal, id: this.businessApproverId, permissions: ['workflow.approval.decide'] },
    }, { requestId: businessApprovalId, decision: 'approved', reason: 'The required information was received' });
  }

  private readonly transferRecipientId = randomUUID() as ExecutionContext['principal']['id'];
  private transferId?: string;

  transferReviewBy?: Date;

  async authorizeBusinessTransfer(reviewAfterMs?: number, deadlineAfterMs?: number) {
    const { wyatt, context, businessRequestId } = this;
    if (!wyatt || !context || !businessRequestId) throw new Error('Expected a business request for transfer');
    this.transferReviewBy = reviewAfterMs === undefined ? undefined : new Date(context.now.getTime() + reviewAfterMs);
    return wyatt.modules.workflow.authorizeRecordTransfer({
      ...context,
      principal: { id: this.transferRecipientId, kind: 'user', permissions: ['workflow.record_transfer.authorize.own'] },
    }, { requestId: businessRequestId, validUntil: new Date(context.now.getTime() + 60_000).toISOString(), reviewBy: this.transferReviewBy?.toISOString(),
      businessDeadline: deadlineAfterMs === undefined ? undefined : new Date(context.now.getTime() + deadlineAfterMs).toISOString(),
    });
  }

  async sendBusinessTransfer(correctRecipient = true, expired = false, delayMs = 0, businessRequestId = this.businessRequestId) {
    const { wyatt, context } = this;
    if (!wyatt || !context || !businessRequestId) throw new Error('Expected a business request for transfer');
    const result = await wyatt.modules.workflow.sendApprovedRecord({
      ...context,
      now: new Date(context.now.getTime() + (expired ? 60_000 : delayMs)),
      principal: { ...context.principal, permissions: ['workflow.record_transfer.send'] },
    }, { requestId: businessRequestId, recipientPrincipalId: correctRecipient ? this.transferRecipientId : randomUUID() });
    if (result.ok) this.transferId = result.value;
    return result;
  }

  async readBusinessTransferResult(recipient = false) {
    const { wyatt, context, transferId } = this;
    if (!wyatt || !context || !transferId) throw new Error('Expected a recorded transfer');
    return wyatt.modules.workflow.getRecordTransferResult({
      ...context,
      principal: {
        ...context.principal,
        id: recipient ? this.transferRecipientId : context.principal.id,
        permissions: ['workflow.record_transfer.result.read'],
      },
    }, { transferId });
  }

  async readOutstandingBusinessTransfers(atReviewPoint: boolean) {
    const { wyatt, context, transferReviewBy } = this;
    if (!wyatt || !context || !transferReviewBy) throw new Error('Expected a transfer review deadline');
    return wyatt.modules.workflow.listOutstandingRecordTransfers({
      ...context,
      now: atReviewPoint ? transferReviewBy : context.now,
      principal: { ...context.principal, permissions: ['workflow.record_transfer.result.read'] },
    }, {});
  }

  async acknowledgeBusinessTransfer(recipient: boolean, rejectLate = false) {
    const { wyatt, context, transferId, transferReviewBy } = this;
    if (!wyatt || !context || !transferId || !transferReviewBy) throw new Error('Expected a transfer review deadline');
    const operation = rejectLate ? wyatt.modules.workflow.rejectLateRecordTransfer : wyatt.modules.workflow.acknowledgeRecordTransfer;
    return operation({
      ...context,
      now: transferReviewBy,
      principal: {
        ...context.principal,
        id: recipient ? this.transferRecipientId : context.principal.id,
        permissions: ['workflow.record_transfer.acknowledge.own'],
      },
    }, { transferId });
  }

  readonly transferAccessReviewerId = randomUUID() as ExecutionContext['principal']['id'];

  async revokeBusinessTransferPermission(authorized = true) {
    const { wyatt, context, businessRequestId } = this;
    if (!wyatt || !context || !businessRequestId) throw new Error('Expected a business request for transfer');
    return wyatt.modules.workflow.revokeRecordTransferPermission({
      ...context,
      principal: {
        id: this.transferAccessReviewerId, kind: 'user',
        permissions: authorized ? ['workflow.record_transfer.permission.revoke'] : [],
      },
    }, { requestId: businessRequestId, recipientPrincipalId: this.transferRecipientId });
  }

  async readBusinessTransferBlock(reviewer: 'sender' | 'recipient' | 'unrelated' = 'sender') {
    const { wyatt, context, businessRequestId } = this;
    if (!wyatt || !context || !businessRequestId) throw new Error('Expected a business request for transfer');
    const ids = { sender: context.principal.id, recipient: this.transferRecipientId, unrelated: this.businessApproverId };
    return wyatt.modules.workflow.getRecordTransferBlock({
      ...context,
      principal: { ...context.principal, id: ids[reviewer], permissions: ['workflow.record_transfer.result.read'] },
    }, { requestId: businessRequestId, recipientPrincipalId: this.transferRecipientId });
  }

  get currentBusinessTransferTarget() {
    if (!this.businessRequestId) throw new Error('Expected a business request for transfer');
    return { requestId: this.businessRequestId, recipientPrincipalId: this.transferRecipientId };
  }

  exchangeRecords: Array<WorkforceScenario['currentBusinessTransferTarget']> = [];

  async markBusinessTransferFailed() {
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected a requester organization');
    return wyatt.modules.workflow.reportRecordTransferFailure({
      ...context,
      principal: { ...context.principal, permissions: ['workflow.record_transfer.failure.record'] },
    }, this.currentBusinessTransferTarget);
  }

  async approveBusinessTransferRecovery(target: WorkforceScenario['currentBusinessTransferTarget'], recipient = true, expired = false) {
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected a requester organization');
    return wyatt.modules.workflow.approveRecordTransferRecovery({
      ...context,
      now: expired ? new Date(context.now.getTime() + 60_000) : context.now,
      principal: {
        ...context.principal,
        id: recipient ? this.transferRecipientId : context.principal.id,
        permissions: ['workflow.record_transfer.recovery.approve.own'],
      },
    }, target);
  }

  async reviewBusinessTransferPriorOutcome(target: WorkforceScenario['currentBusinessTransferTarget'], outsider = false, expired = false) {
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected a requester organization');
    return wyatt.modules.workflow.reviewRecordTransferPriorOutcome({
      ...context,
      now: expired ? new Date(context.now.getTime() + 60_000) : context.now,
      principal: {
        ...context.principal,
        id: outsider ? this.businessApproverId : context.principal.id,
        permissions: ['workflow.record_transfer.result.read'],
      },
    }, target);
  }

  get businessTransferOwnerId() {
    if (!this.context) throw new Error('Expected a requester organization');
    return this.context.principal.id;
  }

  async readBusinessTransferMonitoring(atOffsetMs: number, reviewer: 'owner' | 'recipient' | 'unrelated' | 'without_permission' = 'owner') {
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected a requester organization');
    const ids = {
      owner: context.principal.id, recipient: this.transferRecipientId,
      unrelated: this.businessApproverId, without_permission: context.principal.id,
    };
    return wyatt.modules.workflow.listRecordTransferMonitoringEntries({
      ...context,
      now: new Date(context.now.getTime() + atOffsetMs),
      principal: {
        ...context.principal,
        id: ids[reviewer],
        permissions: reviewer === 'without_permission' ? [] : ['workflow.record_transfer.result.read'],
      },
    }, {});
  }

  async readBusinessTransferExceptions(reviewer: 'owner' | 'recipient' | 'unrelated' | 'without_permission' = 'owner', expired = false) {
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected a requester organization');
    const ids = { owner: context.principal.id, recipient: this.transferRecipientId, unrelated: this.businessApproverId, without_permission: context.principal.id };
    return wyatt.modules.workflow.listRecordTransferExceptions({
      ...context,
      now: expired ? new Date(context.now.getTime() + 60_000) : context.now,
      principal: {
        ...context.principal,
        id: ids[reviewer],
        permissions: reviewer === 'without_permission' ? [] : ['workflow.record_transfer.exception.read'],
      },
    }, {});
  }

  async reconcileBusinessTransferGroup(outsider = false, expired = false) {
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected a requester organization');
    return wyatt.modules.workflow.reconcileRecordTransferGroup({
      ...context,
      now: expired ? new Date(context.now.getTime() + 60_000) : context.now,
      principal: {
        ...context.principal,
        id: outsider ? this.businessApproverId : context.principal.id,
        permissions: ['workflow.record_transfer.result.read'],
      },
    }, { records: this.exchangeRecords });
  }

  async reportBusinessTransferMismatch(recipient = true) {
    const { wyatt, context, transferId } = this;
    if (!wyatt || !context || !transferId) throw new Error('Expected a recorded transfer');
    return wyatt.modules.workflow.reportRecordTransferMismatch({
      ...context,
      principal: {
        ...context.principal,
        id: recipient ? this.transferRecipientId : context.principal.id,
        permissions: ['workflow.record_transfer.mismatch.report.own'],
      },
    }, { transferId, field: 'businessArea', reason: 'different_meaning' });
  }

  async resolveBusinessTransferMismatch(correctedValue: string, recipient = false) {
    const { wyatt, context, transferId } = this;
    if (!wyatt || !context || !transferId) throw new Error('Expected a recorded transfer');
    return wyatt.modules.workflow.resolveRecordTransferMismatch({
      ...context,
      principal: {
        ...context.principal,
        id: recipient ? this.transferRecipientId : context.principal.id,
        permissions: ['workflow.record_transfer.mismatch.resolve'],
      },
    }, { transferId, field: 'businessArea', correctedValue });
  }

  async readBusinessTransferMismatch(reviewer: 'sender' | 'recipient' | 'unrelated') {
    const { wyatt, context, transferId } = this;
    if (!wyatt || !context || !transferId) throw new Error('Expected a recorded transfer');
    const ids = { sender: context.principal.id, recipient: this.transferRecipientId, unrelated: this.businessApproverId };
    return wyatt.modules.workflow.getRecordTransferMismatch({
      ...context,
      principal: { ...context.principal, id: ids[reviewer], permissions: ['workflow.record_transfer.mismatch.read'] },
    }, { transferId, field: 'businessArea' });
  }

  async readBusinessTransferInbox(recipient = true) {
    const { wyatt, context, transferId } = this;
    if (!wyatt || !context || !transferId) throw new Error('Expected a recorded transfer');
    return wyatt.modules.workflow.getReceivedRecordTransfer({
      ...context,
      principal: {
        ...context.principal,
        id: recipient ? this.transferRecipientId : context.principal.id,
        permissions: ['workflow.record_transfer.inbox.read.own'],
      },
    }, { transferId });
  }

  async confirmOrganizationDetails(): Promise<void> {
    const ownerUrl = process.env.DATABASE_OWNER_URL;
    const appUrl = process.env.DATABASE_APP_URL;
    if (!ownerUrl || !appUrl) throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for workforce service scenarios');
    await migrate(ownerUrl);
    await migrateModule(ownerUrl, 'organization', organizationMigrations);
    await migrateModule(ownerUrl, 'workforce', workforceMigrations);
    await migrateModule(ownerUrl, 'workflow', workflowMigrations);
    this.ownerDatabase = createDatabase(ownerUrl);
    this.database = createDatabase(appUrl);
    this.wyatt = createWyattApplication({
      database: this.database,
      organizationBaseDomain: 'localtest.me',
    });
    const creator = {
      id: randomUUID() as ExecutionContext['principal']['id'],
      kind: 'user' as const,
      permissions: ['organization.create'],
    };
    const workspace = await this.wyatt.bootstrap.organization.createWorkspace(creator, {
      name: 'Workforce service scenario',
      primaryOperatingJurisdiction: 'United States',
    });
    if (!workspace.ok) throw new Error('Given step must create the workforce organization');
    this.context = {
      organizationId: workspace.value.id,
      principal: {
        id: randomUUID() as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: [CREATE_STRUCTURE_PERMISSION],
      },
      now: new Date(),
    };
  }
  async confirmEmployeeEngagementDetails(): Promise<void> {
    await this.confirmOrganizationDetails();
    const context = this.context;
    if (!context) throw new Error('Given step must initialize the workforce scenario first');
    this.context = {
      ...context,
      principal: {
        ...context.principal,
        permissions: [...context.principal.permissions, CREATE_EMPLOYEE_PROFILE_PERMISSION],
      },
    };
  }
  async prepareVerifiedCorrection(): Promise<void> {
    await this.confirmEmployeeEngagementDetails();
    await this.createEmployeeProfile();
    const context = this.context;
    if (!context || !this.employeeProfileValue) throw new Error('Given step must create the employee profile first');
    this.context = {
      ...context,
      principal: {
        ...context.principal,
        permissions: [...context.principal.permissions, CORRECT_EMPLOYEE_PROFILE_PERMISSION],
      },
    };
  }

  async recordVerifiedCorrection(): Promise<void> {
    if (!this.wyatt || !this.context || !this.employeeProfileValue) {
      throw new Error('Given step must create the employee profile first');
    }
    this.correctionCommandResult = await this.wyatt.modules.workforce.correctEmployeeProfile(this.context, {
      profileId: this.employeeProfileValue.id,
      decisionDate: this.correctionDetails.decisionDate,
      correctedProfile: this.correctionDetails.correctedProfile,
    });
  }

  async employeeProfileCorrectionHistory(): Promise<Result<unknown>> {
    if (!this.wyatt || !this.context || !this.employeeProfileValue) {
      throw new Error('Given step must create the employee profile first');
    }
    const reviewerContext: ExecutionContext = {
      ...this.context,
      principal: {
        ...this.context.principal,
        id: randomUUID() as ExecutionContext['principal']['id'],
        permissions: [READ_EMPLOYEE_PROFILE_CORRECTION_HISTORY_PERMISSION],
      },
    };
    return this.wyatt.modules.workforce.listEmployeeProfileCorrectionHistory(reviewerContext, {
      profileId: this.employeeProfileValue.id,
    });
  }

  get correctionResult(): Result<unknown> | undefined {
    return this.correctionCommandResult;
  }
  async prepareRetentionReview(): Promise<void> {
    await this.confirmEmployeeEngagementDetails();
    await this.createEmployeeProfile();
    const context = this.context;
    if (!context || !this.employeeProfileValue) throw new Error('Given step must create the employee profile first');
    this.context = {
      ...context,
      principal: {
        ...context.principal,
        id: randomUUID() as ExecutionContext['principal']['id'],
        permissions: [REVIEW_EMPLOYEE_RECORD_RETENTION_PERMISSION],
      },
    };
  }

  async recordRetentionReview(): Promise<void> {
    if (!this.wyatt || !this.context || !this.employeeProfileValue) {
      throw new Error('Given step must create the employee profile first');
    }
    this.retentionReviewCommandResult = await this.wyatt.modules.workforce.reviewEmployeeRecordRetention(this.context, {
      profileId: this.employeeProfileValue.id,
      ...this.retentionReviewInput,
    });
    this.commandResult = this.retentionReviewCommandResult;
  }

  get retentionReviewResult(): Result<unknown> | undefined {
    return this.retentionReviewCommandResult;
  }

  get retentionBasis(): string {
    return this.retentionReviewInput.retentionBasis;
  }

  get retentionOutcome(): string {
    return this.retentionReviewInput.reviewOutcome;
  }
  async prepareConflictingDetails(): Promise<void> {
    await this.confirmEmployeeEngagementDetails();
    await this.createEmployeeProfile();
    const context = this.context;
    const profile = this.employeeProfileValue;
    if (!this.wyatt || !context || !profile) throw new Error('Given step must create the employee profile first');
    const submissionContext: ExecutionContext = {
      ...context,
      principal: {
        ...context.principal,
        permissions: [SUBMIT_EMPLOYEE_PROFILE_CONFLICT_PERMISSION],
      },
    };
    const result = await this.wyatt.modules.workforce.submitEmployeeProfileConflict(submissionContext, {
      profileId: profile.id,
      ...this.conflictingDetails,
    });
    if (!result.ok || typeof result.value !== 'object' || result.value === null || !('id' in result.value)) {
      throw new Error('Given step must create the proposed conflicting details first');
    }
    this.profileConflictId = result.value.id as string;
    this.commandResult = result;
  }

  async reviewConflictingDetails(): Promise<void> {
    if (!this.wyatt || !this.context || !this.profileConflictId) {
      throw new Error('Given step must create the proposed conflicting details first');
    }
    const reviewerContext: ExecutionContext = {
      ...this.context,
      principal: {
        ...this.context.principal,
        id: randomUUID() as ExecutionContext['principal']['id'],
        permissions: [READ_EMPLOYEE_PROFILE_CONFLICT_PERMISSION],
      },
    };
    this.conflictingDetailsCommandResult = await this.wyatt.modules.workforce.getEmployeeProfileConflict(reviewerContext, {
      conflictId: this.profileConflictId,
    });
    this.commandResult = this.conflictingDetailsCommandResult;
  }

  get conflictingDetailsResult(): Result<unknown> | undefined {
    return this.conflictingDetailsCommandResult;
  }
  async prepareFutureAssignmentChange(): Promise<void> {
    await this.confirmEmployeeEngagementDetails();
    await this.createEmployeeProfile();
    const context = this.context;
    if (!context || !this.employeeProfileValue) throw new Error('Given step must create the employee profile first');
    this.context = {
      ...context,
      principal: {
        ...context.principal,
        permissions: [SCHEDULE_FUTURE_EMPLOYEE_ASSIGNMENT_PERMISSION],
      },
    };
  }

  async recordFutureAssignmentChange(): Promise<void> {
    if (!this.wyatt || !this.context || !this.employeeProfileValue) {
      throw new Error('Given step must create the employee profile first');
    }
    this.futureAssignmentScheduleResult = await this.wyatt.modules.workforce.scheduleFutureEmployeeAssignment(this.context, {
      profileId: this.employeeProfileValue.id,
      ...this.futureAssignmentChange,
    });
    this.commandResult = this.futureAssignmentScheduleResult;
  }

  async scheduledEmployeeAssignments(): Promise<Result<unknown>> {
    if (!this.wyatt || !this.context || !this.employeeProfileValue) {
      throw new Error('Given step must create the employee profile first');
    }
    const reviewerContext: ExecutionContext = {
      ...this.context,
      principal: {
        ...this.context.principal,
        id: randomUUID() as ExecutionContext['principal']['id'],
        permissions: [READ_FUTURE_EMPLOYEE_ASSIGNMENTS_PERMISSION],
      },
    };
    return this.wyatt.modules.workforce.listFutureEmployeeAssignments(reviewerContext, {
      profileId: this.employeeProfileValue.id,
    });
  }
  async prepareAssignmentChange(): Promise<void> {
    await this.confirmEmployeeEngagementDetails();
    await this.createEmployeeProfile();
    const context = this.context;
    if (!context || !this.employeeProfileValue) throw new Error('Given step must create the employee profile first');
    this.context = {
      ...context,
      principal: {
        ...context.principal,
        permissions: [...context.principal.permissions, UPDATE_EMPLOYEE_ASSIGNMENT_PERMISSION],
      },
    };
  }

  async recordApprovedAssignmentChange(): Promise<void> {
    if (!this.wyatt || !this.context || !this.employeeProfileValue) {
      throw new Error('Given step must create the employee profile first');
    }
    this.assignmentUpdateCommandResult = await this.wyatt.modules.workforce.updateEmployeeProfileAssignment(this.context, {
      profileId: this.employeeProfileValue.id,
      managerId: this.assignmentChange.managerId,
      workLocation: this.assignmentChange.workLocation,
    });
  }

  async currentEmployeeProfile(asOf?: Date): Promise<Result<unknown>> {
    if (!this.wyatt || !this.context || !this.employeeProfileValue) {
      throw new Error('Given step must create the employee profile first');
    }
    const readerContext: ExecutionContext = {
      ...this.context,
      now: asOf ?? this.context.now,
      principal: {
        ...this.context.principal,
        permissions: ['workforce.employee_profile.read'],
      },
    };
    return this.wyatt.modules.workforce.getEmployeeProfile(readerContext, {
      profileId: this.employeeProfileValue.id,
    });
  }

  async priorEmployeeAssignments(): Promise<Result<unknown>> {
    if (!this.wyatt || !this.context || !this.employeeProfileValue) {
      throw new Error('Given step must create the employee profile first');
    }
    const reviewerContext: ExecutionContext = {
      ...this.context,
      principal: {
        ...this.context.principal,
        id: randomUUID() as ExecutionContext['principal']['id'],
        permissions: [READ_EMPLOYEE_ASSIGNMENT_HISTORY_PERMISSION],
      },
    };
    return this.wyatt.modules.workforce.listEmployeeProfileAssignmentHistory(
      reviewerContext,
      { profileId: this.employeeProfileValue.id },
    );
  }

  get assignmentUpdateResult(): Result<unknown> | undefined {
    return this.assignmentUpdateCommandResult;
  }
  async prepareRestrictedEmployeeProfile(): Promise<void> {
    await this.confirmEmployeeEngagementDetails();
    await this.createEmployeeProfile();
  }

  async requestRestrictedEmployeeProfile(): Promise<void> {
    if (!this.wyatt || !this.context || !this.employeeProfileValue) {
      throw new Error('Given step must create the restricted workforce profile first');
    }
    const restrictedContext: ExecutionContext = {
      ...this.context,
      principal: {
        ...this.context.principal,
        id: randomUUID() as ExecutionContext['principal']['id'],
        permissions: [],
      },
    };
    this.restrictedEmployeeProfileCommandResult = await this.wyatt.modules.workforce.getEmployeeProfile(
      restrictedContext,
      { profileId: this.employeeProfileValue.id },
    );
  }

  get restrictedEmployeeProfileResult(): Result<unknown> | undefined {
    return this.restrictedEmployeeProfileCommandResult;
  }
  async confirmContractorEngagementDetails(): Promise<void> {
    await this.confirmOrganizationDetails();
    const context = this.context;
    if (!context) throw new Error('Given step must initialize the workforce scenario first');
    this.context = {
      ...context,
      principal: {
        ...context.principal,
        permissions: [...context.principal.permissions, CREATE_CONTRACTOR_PROFILE_PERMISSION],
      },
    };
  }

  async createContractorProfile(): Promise<void> {
    if (!this.wyatt || !this.context) throw new Error('Given step must initialize the workforce scenario first');
    this.contractorProfileCommandResult = await this.wyatt.modules.workforce.createContractorProfile(this.context, this.contractorProfileDetails);
    this.commandResult = this.contractorProfileCommandResult;
    if (this.contractorProfileCommandResult.ok && typeof this.contractorProfileCommandResult.value === 'object' && this.contractorProfileCommandResult.value !== null && 'id' in this.contractorProfileCommandResult.value) {
      this.contractorProfileValue = this.contractorProfileCommandResult.value as { readonly id: string };
    }
  }

  private proposedContractorAgreementId?: string;

  async prepareContractorAgreementProposal() {
    await this.confirmContractorEngagementDetails();
    await this.createContractorProfile();
    const draft = await this.recordContractorAgreementDraft(this.contractorAgreementDraftInput);
    if (!draft.ok) throw new Error('Expected a recorded contractor agreement draft');
  }

  get contractorAgreementDraftInput(): RecordContractorAgreementDraftInput {
    const contractorProfileId = this.contractorProfileValue?.id;
    if (!contractorProfileId) throw new Error('Expected a contractor profile for the agreement draft');
    return {
      contractorProfileId,
      engagingParty: 'North Warehouse Services',
      contractorParty: 'Taylor Example',
      scope: 'Prepare the inventory reconciliation report.',
      compensation: { amountMinor: 125075, currency: 'USD', paymentBasis: 'Upon delivery of the report' },
    };
  }

  async recordContractorAgreementDraft(input: RecordContractorAgreementDraftInput, authorized = true) {
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected an agreement administrator');
    const result = await wyatt.modules.workforce.recordContractorAgreementDraft({
      ...context,
      principal: { ...context.principal, permissions: authorized ? ['workforce.contractor_agreement_draft.record'] : [] },
    }, input);
    if (result.ok) this.proposedContractorAgreementId = result.value;
    return result;
  }

  async readContractorAgreementDraft(access: 'authorized' | 'unauthorized' | 'other_organization' = 'authorized') {
    const { wyatt, context, proposedContractorAgreementId: draftId } = this;
    if (!wyatt || !context || !draftId) throw new Error('Expected a recorded contractor agreement draft');
    return wyatt.modules.workforce.getContractorAgreementDraft({
      ...context,
      organizationId: access === 'other_organization' ? randomUUID() as ExecutionContext['organizationId'] : context.organizationId,
      principal: { ...context.principal, permissions: access === 'unauthorized' ? [] : ['workforce.contractor_agreement_draft.read'] },
    }, { draftId });
  }

  async configureContractorAgreementApprovalPolicy(action = CONTRACTOR_AGREEMENT_SEND_APPROVAL_ACTION) {
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected an agreement administrator');
    const policyAdmin = {
      ...context,
      principal: { ...context.principal, permissions: ['organization.approval-policy.manage'] },
    };
    const group = await wyatt.modules.workflow.configureApprovalGroup(policyAdmin, {
      name: action, approverPrincipalIds: [this.businessApproverId],
    });
    if (!group.ok) throw new Error('Expected an approval group for the policy');
    return wyatt.modules.workflow.configureApprovalPolicy(policyAdmin, {
      action, expression: { groupId: group.value.id, mode: 'oneOf' },
    });
  }

  async readContractorAgreementApprovalPolicy(access: 'authorized' | 'unauthorized' | 'other_organization' = 'authorized') {
    const { wyatt, context, proposedContractorAgreementId } = this;
    if (!wyatt || !context || !proposedContractorAgreementId) throw new Error('Expected a contractor agreement draft');
    return wyatt.modules.workflow.getContractorAgreementApprovalPolicy({
      ...context,
      organizationId: access === 'other_organization' ? randomUUID() as ExecutionContext['organizationId'] : context.organizationId,
      principal: {
        ...context.principal,
        permissions: access === 'unauthorized' ? [] : ['workflow.contractor_agreement_approval_policy.read'],
      },
    }, {});
  }

  async requestContractorAgreementApproval(authorized = true) {
    const { wyatt, context, proposedContractorAgreementId: subjectId } = this;
    if (!wyatt || !context || !subjectId) throw new Error('Expected a contractor agreement draft');
    return wyatt.modules.workflow.requestApproval({
      ...context,
      principal: { ...context.principal, permissions: authorized ? ['workflow.approval.request'] : [] },
    }, { action: CONTRACTOR_AGREEMENT_SEND_APPROVAL_ACTION, subjectId });
  }

  async decideContractorAgreementApproval(
    requestId: string, decision: 'approved' | 'rejected', reason: string, assigned = true,
  ) {
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected an agreement approval context');
    return wyatt.modules.workflow.decideApprovalRequest({
      ...context,
      principal: {
        ...context.principal,
        id: assigned ? this.businessApproverId : randomUUID() as ExecutionContext['principal']['id'],
        permissions: ['workflow.approval.decide'],
      },
    }, { requestId, decision, reason });
  }

  async listContractorAgreementApprovalRequests() {
    const { wyatt, context, proposedContractorAgreementId } = this;
    if (!wyatt || !context || !proposedContractorAgreementId) throw new Error('Expected a contractor agreement draft');
    return wyatt.modules.workflow.listApprovalRequestsForSubject(context, {
      action: CONTRACTOR_AGREEMENT_SEND_APPROVAL_ACTION, subjectId: proposedContractorAgreementId,
    });
  }

  async publishContractorAgreementTerms(authorized = true) {
    const { wyatt, context, proposedContractorAgreementId: draftId } = this;
    if (!wyatt || !context || !draftId) throw new Error('Expected a recorded contractor agreement draft');
    return wyatt.modules.workforce.publishContractorAgreementTerms({
      ...context,
      principal: { ...context.principal, permissions: authorized ? ['workforce.contractor_agreement_terms.publish'] : [] },
    }, { draftId });
  }

  async readContractorAgreementStatus(viewer: 'contractor' | 'administrator' | 'unlinked' | 'other_organization') {
    const { wyatt, context, proposedContractorAgreementId: draftId } = this;
    if (!wyatt || !context || !draftId) throw new Error('Expected a contractor agreement draft');
    return wyatt.modules.workforce.getContractorAgreementStatus({
      ...context,
      organizationId: viewer === 'other_organization' ? randomUUID() as ExecutionContext['organizationId'] : context.organizationId,
      principal: {
        ...context.principal,
        id: viewer === 'contractor' ? this.contractorPrincipalId : context.principal.id,
        permissions: viewer === 'administrator' || viewer === 'other_organization' ? ['workforce.contractor_agreement_draft.read'] : [],
      },
    }, { draftId });
  }

  async readOwnContractorAgreementTerms(viewer: 'contractor' | 'unlinked' | 'other_organization' = 'contractor') {
    const { wyatt, context, proposedContractorAgreementId: draftId } = this;
    if (!wyatt || !context || !draftId) throw new Error('Expected a recorded contractor agreement draft');
    return wyatt.modules.workforce.getOwnContractorAgreementTerms({
      ...context,
      organizationId: viewer === 'other_organization' ? randomUUID() as ExecutionContext['organizationId'] : context.organizationId,
      principal: { ...context.principal, id: viewer === 'unlinked' ? context.principal.id : this.contractorPrincipalId, permissions: [] },
    }, { draftId });
  }

  private contractorAgreementAmendmentId?: string;

  async proposeContractorAgreementAmendment(changes: Omit<ProposeContractorAgreementAmendmentInput, 'draftId'>, authorized = true) {
    const { wyatt, context, proposedContractorAgreementId: draftId } = this;
    if (!wyatt || !context || !draftId) throw new Error('Expected a recorded contractor agreement draft');
    const result = await wyatt.modules.workforce.proposeContractorAgreementAmendment({
      ...context,
      principal: { ...context.principal, permissions: authorized ? ['workforce.contractor_agreement_amendment.propose'] : [] },
    }, { draftId, ...changes });
    if (result.ok) this.contractorAgreementAmendmentId = result.value;
    return result;
  }

  async readContractorAgreementAmendment(access: 'authorized' | 'unauthorized' | 'other_organization' = 'authorized') {
    const { wyatt, context, contractorAgreementAmendmentId: amendmentId } = this;
    if (!wyatt || !context || !amendmentId) throw new Error('Expected a recorded contractor agreement amendment');
    return wyatt.modules.workforce.getContractorAgreementAmendment({
      ...context,
      organizationId: access === 'other_organization' ? randomUUID() as ExecutionContext['organizationId'] : context.organizationId,
      principal: { ...context.principal, permissions: access === 'unauthorized' ? [] : ['workforce.contractor_agreement_amendment.read'] },
    }, { amendmentId });
  }

  contractorAmendmentPair?: CompareContractorAgreementAmendmentsInput;

  async publishContractorAgreementAmendment(amendmentId: string, authorized = true) {
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected an agreement administrator');
    return wyatt.modules.workforce.publishContractorAgreementAmendment({
      ...context,
      principal: { ...context.principal, permissions: authorized ? ['workforce.contractor_agreement_amendment.publish'] : [] },
    }, { amendmentId });
  }

  async compareOwnContractorAgreementAmendments(
    input: CompareContractorAgreementAmendmentsInput,
    viewer: 'contractor' | 'unlinked' | 'other_organization' = 'contractor',
  ) {
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected a contractor organization');
    return wyatt.modules.workforce.compareOwnContractorAgreementAmendments({
      ...context,
      organizationId: viewer === 'other_organization' ? randomUUID() as ExecutionContext['organizationId'] : context.organizationId,
      principal: { ...context.principal, id: viewer === 'unlinked' ? context.principal.id : this.contractorPrincipalId, permissions: [] },
    }, input);
  }

  private readonly contractorPrincipalId = randomUUID() as ExecutionContext['principal']['id'];

  async linkContractorAccount(authorized = true) {
    const { wyatt, context, contractorProfileId } = this;
    if (!wyatt || !context || !contractorProfileId) throw new Error('Expected a contractor profile');
    return wyatt.modules.workforce.linkContractorProfileAccount({
      ...context,
      principal: { ...context.principal, permissions: authorized ? ['workforce.contractor_profile.account_link'] : [] },
    }, { contractorProfileId, contractorPrincipalId: this.contractorPrincipalId });
  }

  async readOwnContractorProfile(viewer: 'contractor' | 'unlinked' | 'other_organization' | 'client' = 'contractor') {
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected a contractor organization');
    return wyatt.modules.workforce.getOwnContractorProfile({
      ...context,
      organizationId: viewer === 'other_organization' ? randomUUID() as ExecutionContext['organizationId'] : context.organizationId,
      principal: {
        kind: viewer === 'client' ? 'client' : 'user',
        id: viewer === 'unlinked' ? context.principal.id : this.contractorPrincipalId,
        permissions: [],
      },
    });
  }

  otherContractorProfileId?: string;

  async createOtherContractorProfile() {
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected a contractor organization');
    const result = await wyatt.modules.workforce.createContractorProfile(context, {
      personId: randomUUID(),
      workDetails: 'Review warehouse inventory controls',
      occupation: 'Inventory auditor',
    });
    if (!result.ok || typeof result.value !== 'object' || result.value === null || !('id' in result.value)) {
      throw new Error('Expected a second contractor profile');
    }
    this.otherContractorProfileId = result.value.id as string;
    const linked = await wyatt.modules.workforce.linkContractorProfileAccount({
      ...context,
      principal: { ...context.principal, permissions: ['workforce.contractor_profile.account_link'] },
    }, { contractorProfileId: this.otherContractorProfileId, contractorPrincipalId: randomUUID() });
    if (!linked.ok) throw new Error('Expected the second contractor to have a separate account link');
  }

  async reviewContractorProfile(profileId: string | undefined) {
    const { wyatt, context } = this;
    if (!wyatt || !context || !profileId) throw new Error('Expected a targeted contractor profile');
    return wyatt.modules.workforce.reviewContractorProfile({
      ...context,
      principal: { kind: 'user', id: this.contractorPrincipalId, permissions: [] },
    }, { profileId });
  }

  async submitContractorCorrection(proposedValue: string, linked = true) {
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected a contractor organization');
    return wyatt.modules.workforce.submitContractorProfileCorrectionRequest({
      ...context,
      principal: { kind: 'user', id: linked ? this.contractorPrincipalId : context.principal.id, permissions: [] },
    }, { field: 'occupation', proposedValue });
  }

  contractorCorrectionRequestId?: string;

  async readOwnContractorCorrection(linked = true) {
    const { wyatt, context, contractorCorrectionRequestId } = this;
    if (!wyatt || !context || !contractorCorrectionRequestId) throw new Error('Expected a contractor correction request');
    return wyatt.modules.workforce.getOwnContractorProfileCorrectionRequest({
      ...context,
      principal: { kind: 'user', id: linked ? this.contractorPrincipalId : context.principal.id, permissions: [] },
    }, { requestId: contractorCorrectionRequestId });
  }

  async reviewContractorCorrections(authorized = true, sameOrganization = true) {
    const { wyatt, context, contractorProfileId } = this;
    if (!wyatt || !context || !contractorProfileId) throw new Error('Expected a contractor profile');
    return wyatt.modules.workforce.listContractorProfileCorrectionRequests({
      ...context,
      organizationId: sameOrganization ? context.organizationId : randomUUID() as ExecutionContext['organizationId'],
      principal: {
        ...context.principal,
        permissions: authorized ? ['workforce.contractor_profile.correction_request.review'] : [],
      },
    }, { profileId: contractorProfileId });
  }

  async pendingClassificationReviews(): Promise<Result<unknown>> {
    if (!this.wyatt || !this.context) throw new Error('Given step must initialize the workforce scenario first');
    const reviewerContext: ExecutionContext = {
      ...this.context,
      principal: {
        ...this.context.principal,
        id: randomUUID() as ExecutionContext['principal']['id'],
        permissions: [REVIEW_CONTRACTOR_CLASSIFICATION_PERMISSION],
      },
    };
    return this.wyatt.modules.workforce.listPendingContractorClassificationReviews(reviewerContext, {});
  }

  get contractorProfileResult(): Result<unknown> | undefined {
    return this.contractorProfileCommandResult;
  }

  get contractorProfileId(): string | undefined {
    return this.contractorProfileValue?.id;
  }

  async createEmployeeProfile(): Promise<void> {
    if (!this.wyatt || !this.context) throw new Error('Given step must initialize the workforce scenario first');
    this.commandResult = await this.wyatt.modules.workforce.createEmployeeProfile(this.context, this.employeeProfileDetails);
    if (this.commandResult.ok && typeof this.commandResult.value === 'object' && this.commandResult.value !== null && 'id' in this.commandResult.value) {
      this.employeeProfileValue = this.commandResult.value as { readonly id: string };
    }
  }
  async prepareEmployeeAccountLink(): Promise<void> {
    await this.confirmEmployeeEngagementDetails();
    await this.createEmployeeProfile();
    const context = this.context;
    if (!context || !this.employeeProfileValue || !this.commandResult?.ok) {
      throw new Error('Given step must create the employee profile before linking an account');
    }
    this.targetEmployeePrincipalId = randomUUID() as ExecutionContext['principal']['id'];
    this.context = {
      ...context,
      principal: {
        ...context.principal,
        permissions: [...context.principal.permissions, LINK_EMPLOYEE_PROFILE_ACCOUNT_PERMISSION],
      },
    };
  }

  confirmEmployeeAccountIsUnlinked(): void {
    if (!this.targetEmployeePrincipalId || !this.employeeProfileValue) {
      throw new Error('Given step must create an unlinked account and employee profile first');
    }
  }

  async linkEmployeeAccountToProfile(): Promise<void> {
    if (!this.wyatt || !this.context || !this.employeeProfileValue || !this.targetEmployeePrincipalId) {
      throw new Error('Given steps must establish the employee profile and target account first');
    }
    this.employeeAccountLinkCommandResult = await this.wyatt.modules.workforce.linkEmployeeProfileAccount(this.context, {
      employeeProfileId: this.employeeProfileValue.id,
      employeePrincipalId: this.targetEmployeePrincipalId,
    });
  }

  get employeeAccountLinkResult(): Result<unknown> | undefined {
    return this.employeeAccountLinkCommandResult;
  }

  get employeeAccountPrincipalId(): string | undefined {
    return this.targetEmployeePrincipalId;
  }

  get accountLinkAdministratorPrincipalId(): string | undefined {
    return this.context?.principal.id;
  }

  get accountLinkCreatedAt(): Date | undefined {
    return this.context?.now;
  }

  employeeAgreementId?: string;

  async recordEmployeeAgreementProgress(input: RecordEmployeeAgreementProgressInput, authorized = true) {
    const { wyatt, employeeRecordOwnerContext: administrator } = this;
    if (!wyatt || !administrator) throw new Error('Expected an agreement administrator');
    return wyatt.modules.workforce.recordEmployeeAgreementProgress({
      ...administrator,
      principal: { ...administrator.principal, permissions: authorized ? ['workforce.employee_agreement_progress.record'] : [] },
    }, input);
  }

  async readEmployeeAgreementProgress(access: 'authorized' | 'unauthorized' | 'other_organization' = 'authorized') {
    const { wyatt, employeeRecordOwnerContext: administrator, employeeAgreementId } = this;
    if (!wyatt || !administrator || !employeeAgreementId) throw new Error('Expected a recorded agreement');
    return wyatt.modules.workforce.getEmployeeAgreementProgress({
      ...administrator,
      organizationId: access === 'other_organization' ? randomUUID() as ExecutionContext['organizationId'] : administrator.organizationId,
      principal: {
        ...administrator.principal, permissions: access === 'unauthorized' ? [] : ['workforce.employee_agreement_progress.read'],
      },
    }, { agreementId: employeeAgreementId });
  }

  employeeAgreementCorrectionId?: string;

  async proposeEmployeeAgreementCorrection(input: ProposeEmployeeAgreementCorrectionInput, authorized = true) {
    const { wyatt, employeeRecordOwnerContext: administrator } = this;
    if (!wyatt || !administrator) throw new Error('Expected an agreement administrator');
    return wyatt.modules.workforce.proposeEmployeeAgreementCorrection({
      ...administrator,
      principal: { ...administrator.principal, permissions: authorized ? ['workforce.employee_agreement_correction.propose'] : [] },
    }, input);
  }

  async readEmployeeAgreementCorrection(access: 'authorized' | 'unauthorized' | 'other_organization' = 'authorized') {
    const { wyatt, employeeRecordOwnerContext: administrator, employeeAgreementCorrectionId } = this;
    if (!wyatt || !administrator || !employeeAgreementCorrectionId) throw new Error('Expected an agreement correction proposal');
    return wyatt.modules.workforce.getEmployeeAgreementCorrection({
      ...administrator,
      organizationId: access === 'other_organization' ? randomUUID() as ExecutionContext['organizationId'] : administrator.organizationId,
      principal: {
        ...administrator.principal,
        permissions: access === 'unauthorized' ? [] : ['workforce.employee_agreement_correction.read'],
      },
    }, { correctionId: employeeAgreementCorrectionId });
  }

  renewalTerms?: { employeeTermId: string; contractorTermId: string };

  async prepareAgreementRenewalTerms(endsOn: string) {
    await this.prepareOwnEmployeeProfile();
    const { wyatt, employeeRecordOwnerContext: administrator, employeeProfileId } = this;
    if (!wyatt || !administrator || !employeeProfileId) throw new Error('Expected an agreement administrator and employee');
    const agreement = await this.recordEmployeeAgreementProgress({ employeeProfileId, reviewStatus: 'reviewed' });
    if (!agreement.ok) throw new Error('Expected an employee agreement record');
    this.employeeAgreementId = agreement.value.agreementId;
    const contractor = await wyatt.modules.workforce.createContractorProfile({
      ...administrator,
      principal: { ...administrator.principal, permissions: [CREATE_CONTRACTOR_PROFILE_PERMISSION] },
    }, this.contractorProfileDetails);
    if (!contractor.ok) throw new Error('Expected a contractor profile');
    this.contractorProfileValue = contractor.value;
    const employeeTerm = await this.recordAgreementTerm({ employeeAgreementId: agreement.value.agreementId, endsOn });
    const contractorTerm = await this.recordAgreementTerm({ contractorProfileId: contractor.value.id, endsOn });
    if (!employeeTerm.ok || !contractorTerm.ok) throw new Error('Expected the agreement end dates to be recorded');
    this.renewalTerms = { employeeTermId: employeeTerm.value, contractorTermId: contractorTerm.value };
  }

  async recordAgreementTerm(input: RecordAgreementTermInput) {
    const { wyatt, employeeRecordOwnerContext: administrator } = this;
    if (!wyatt || !administrator) throw new Error('Expected an agreement administrator');
    return wyatt.modules.workforce.recordAgreementTerm({
      ...administrator,
      principal: { ...administrator.principal, permissions: ['workforce.agreement_term.record'] },
    }, input);
  }

  async reviewAgreementRenewal(input: ReviewAgreementRenewalInput, access: 'authorized' | 'unauthorized' | 'other_organization' = 'authorized') {
    const { wyatt, employeeRecordOwnerContext: administrator } = this;
    if (!wyatt || !administrator) throw new Error('Expected an agreement administrator');
    return wyatt.modules.workforce.reviewAgreementRenewal({
      ...administrator,
      organizationId: access === 'other_organization' ? randomUUID() as ExecutionContext['organizationId'] : administrator.organizationId,
      principal: { ...administrator.principal, permissions: access === 'unauthorized' ? [] : ['workforce.agreement_renewal.review'] },
    }, input);
  }

  agreementTerminationProposalId?: string;

  async proposeAgreementTermination(input: ProposeAgreementTerminationInput, authorized = true) {
    const { wyatt, employeeRecordOwnerContext: administrator } = this;
    if (!wyatt || !administrator) throw new Error('Expected an agreement administrator');
    return wyatt.modules.workforce.proposeAgreementTermination({
      ...administrator,
      principal: { ...administrator.principal, permissions: authorized ? ['workforce.agreement_termination.propose'] : [] },
    }, input);
  }

  async readAgreementTerminationProposal(access: 'authorized' | 'unauthorized' | 'other_organization' = 'authorized') {
    const { wyatt, employeeRecordOwnerContext: administrator, agreementTerminationProposalId: proposalId } = this;
    if (!wyatt || !administrator || !proposalId) throw new Error('Expected a termination proposal');
    return wyatt.modules.workforce.getAgreementTerminationProposal({
      ...administrator,
      organizationId: access === 'other_organization' ? randomUUID() as ExecutionContext['organizationId'] : administrator.organizationId,
      principal: { ...administrator.principal, permissions: access === 'unauthorized' ? [] : ['workforce.agreement_termination.read'] },
    }, { proposalId });
  }

  agreementDocumentId?: string;

  async recordAgreementDocument(input: RecordAgreementDocumentInput, authorized = true) {
    const { wyatt, employeeRecordOwnerContext: administrator } = this;
    if (!wyatt || !administrator) throw new Error('Expected an agreement administrator');
    return wyatt.modules.workforce.recordAgreementDocument({
      ...administrator,
      principal: { ...administrator.principal, permissions: authorized ? ['workforce.agreement_document.record'] : [] },
    }, input);
  }

  async readAgreementDocument(access: 'authorized' | 'progress_only' | 'other_organization' = 'authorized') {
    const { wyatt, employeeRecordOwnerContext: administrator, agreementDocumentId: documentId } = this;
    if (!wyatt || !administrator || !documentId) throw new Error('Expected a recorded agreement document');
    return wyatt.modules.workforce.getAgreementDocument({
      ...administrator,
      organizationId: access === 'other_organization' ? randomUUID() as ExecutionContext['organizationId'] : administrator.organizationId,
      principal: {
        ...administrator.principal,
        permissions: access === 'progress_only' ? ['workforce.employee_agreement_progress.read'] : ['workforce.agreement_document.read'],
      },
    }, { documentId });
  }

  get agreementRetentionReviewDate() {
    if (!this.employeeRecordOwnerContext) throw new Error('Expected an agreement administrator');
    return this.employeeRecordOwnerContext.now.toISOString().slice(0, 10);
  }

  async scheduleAgreementRetention(input: ScheduleAgreementRetentionInput, authorized = true) {
    const { wyatt, employeeRecordOwnerContext: administrator } = this;
    if (!wyatt || !administrator) throw new Error('Expected an agreement administrator');
    return wyatt.modules.workforce.scheduleAgreementRetention({
      ...administrator,
      principal: { ...administrator.principal, permissions: authorized ? ['workforce.agreement_retention.schedule'] : [] },
    }, input);
  }

  async reviewAgreementRetention(access: 'authorized' | 'unauthorized' | 'other_organization' = 'authorized') {
    const { wyatt, employeeRecordOwnerContext: administrator, agreementDocumentId: documentId } = this;
    if (!wyatt || !administrator || !documentId) throw new Error('Expected a recorded agreement document');
    return wyatt.modules.workforce.reviewAgreementRetention({
      ...administrator,
      organizationId: access === 'other_organization' ? randomUUID() as ExecutionContext['organizationId'] : administrator.organizationId,
      principal: { ...administrator.principal, permissions: access === 'unauthorized' ? [] : ['workforce.agreement_retention.review'] },
    }, { documentId });
  }

  contractorRenewalProposalId?: string;

  async publishContractorRenewalProposal(reviewId: string, authorized = true) {
    const { wyatt, employeeRecordOwnerContext: administrator } = this;
    if (!wyatt || !administrator) throw new Error('Expected an agreement administrator');
    return wyatt.modules.workforce.publishContractorRenewalProposal({
      ...administrator,
      principal: { ...administrator.principal, permissions: authorized ? ['workforce.contractor_renewal.publish'] : [] },
    }, { reviewId });
  }

  async readOwnContractorRenewalProposal(viewer: 'contractor' | 'unlinked' | 'other_organization' = 'contractor') {
    const { wyatt, employeeRecordOwnerContext: administrator, contractorRenewalProposalId: reviewId } = this;
    if (!wyatt || !administrator || !reviewId) throw new Error('Expected a contractor renewal proposal');
    return wyatt.modules.workforce.getOwnContractorRenewalProposal({
      ...administrator,
      organizationId: viewer === 'other_organization' ? randomUUID() as ExecutionContext['organizationId'] : administrator.organizationId,
      principal: { ...administrator.principal, id: viewer === 'unlinked' ? administrator.principal.id : this.contractorPrincipalId, permissions: [] },
    }, { reviewId });
  }

  async publishContractorTerminationNotice(noticeText: string, authorized = true) {
    const { wyatt, employeeRecordOwnerContext: administrator, agreementTerminationProposalId: proposalId } = this;
    if (!wyatt || !administrator || !proposalId) throw new Error('Expected a termination proposal');
    return wyatt.modules.workforce.publishContractorTerminationNotice({
      ...administrator,
      principal: { ...administrator.principal, permissions: authorized ? ['workforce.contractor_termination_notice.publish'] : [] },
    }, { proposalId, noticeText });
  }

  async readOwnContractorTerminationNotice(viewer: 'contractor' | 'unlinked' | 'other_organization' = 'contractor') {
    const { wyatt, employeeRecordOwnerContext: administrator, agreementTerminationProposalId: proposalId } = this;
    if (!wyatt || !administrator || !proposalId) throw new Error('Expected a termination proposal');
    return wyatt.modules.workforce.getOwnContractorTerminationNotice({
      ...administrator,
      organizationId: viewer === 'other_organization' ? randomUUID() as ExecutionContext['organizationId'] : administrator.organizationId,
      principal: { ...administrator.principal, id: viewer === 'unlinked' ? administrator.principal.id : this.contractorPrincipalId, permissions: [] },
    }, { proposalId });
  }

  async recordEmployeeAgreementDraft(input: RecordEmployeeAgreementDraftInput, authorized = true) {
    const { wyatt, employeeRecordOwnerContext: administrator } = this;
    if (!wyatt || !administrator) throw new Error('Expected an agreement administrator');
    const result = await wyatt.modules.workforce.recordEmployeeAgreementDraft({
      ...administrator,
      principal: { ...administrator.principal, permissions: authorized ? ['workforce.employee_agreement_draft.record'] : [] },
    }, input);
    if (result.ok) this.employeeAgreementId = result.value;
    return result;
  }

  async readEmployeeAgreementDraft(access: 'authorized' | 'progress_only' | 'other_organization' = 'authorized') {
    const { wyatt, employeeRecordOwnerContext: administrator, employeeAgreementId: agreementId } = this;
    if (!wyatt || !administrator || !agreementId) throw new Error('Expected a recorded employee agreement draft');
    return wyatt.modules.workforce.getEmployeeAgreementDraft({
      ...administrator,
      organizationId: access === 'other_organization' ? randomUUID() as ExecutionContext['organizationId'] : administrator.organizationId,
      principal: {
        ...administrator.principal,
        permissions: access === 'progress_only' ? ['workforce.employee_agreement_progress.read'] : ['workforce.employee_agreement_draft.read'],
      },
    }, { agreementId });
  }

  async publishEmployeeAgreementTerms(authorized = true) {
    const { wyatt, employeeRecordOwnerContext: administrator, employeeAgreementId: agreementId } = this;
    if (!wyatt || !administrator || !agreementId) throw new Error('Expected a recorded employee agreement draft');
    return wyatt.modules.workforce.publishEmployeeAgreementTerms({
      ...administrator,
      principal: { ...administrator.principal, permissions: authorized ? ['workforce.employee_agreement_terms.publish'] : [] },
    }, { agreementId });
  }

  async readOwnEmployeeAgreementTerms(viewer: 'employee' | 'unlinked' | 'other_organization' = 'employee', asOf?: Date) {
    const { wyatt, context, employeeRecordOwnerContext, employeeAgreementId: agreementId } = this;
    if (!wyatt || !context || !employeeRecordOwnerContext || !agreementId) throw new Error('Expected a linked employee and agreement');
    const actor = viewer === 'unlinked' ? employeeRecordOwnerContext : context;
    return wyatt.modules.workforce.getOwnEmployeeAgreementTerms({
      ...actor,
      now: asOf ?? actor.now,
      organizationId: viewer === 'other_organization' ? randomUUID() as ExecutionContext['organizationId'] : actor.organizationId,
    }, { agreementId });
  }

  async changeEmployeeAgreementWorkLocation() {
    const { wyatt, employeeRecordOwnerContext: administrator, employeeProfileId } = this;
    if (!wyatt || !administrator || !employeeProfileId) throw new Error('Expected a recorded employee profile');
    return wyatt.modules.workforce.updateEmployeeProfileAssignment({
      ...administrator,
      principal: { ...administrator.principal, permissions: [UPDATE_EMPLOYEE_ASSIGNMENT_PERMISSION] },
    }, { profileId: employeeProfileId, ...this.assignmentChange });
  }

  async reviewEmployeeAgreementLocation(access: 'authorized' | 'unauthorized' | 'other_organization' = 'authorized') {
    const { wyatt, employeeRecordOwnerContext: administrator, employeeAgreementId: agreementId } = this;
    if (!wyatt || !administrator || !agreementId) throw new Error('Expected a recorded employee agreement draft');
    return wyatt.modules.workforce.reviewEmployeeAgreementLocation({
      ...administrator,
      organizationId: access === 'other_organization' ? randomUUID() as ExecutionContext['organizationId'] : administrator.organizationId,
      principal: { ...administrator.principal, permissions: access === 'unauthorized' ? [] : ['workforce.employee_agreement_location.review'] },
    }, { agreementId });
  }

  get employeeAgreementSignerPrincipalId() {
    return this.targetEmployeePrincipalId;
  }

  async approveEmployeeAgreementVersion(subjectId = this.employeeAgreementId) {
    const { wyatt, employeeRecordOwnerContext: administrator } = this;
    if (!wyatt || !administrator || !subjectId) throw new Error('Expected a reviewed employee agreement');
    const action = 'contracts.employee_agreement.send';
    const request = await wyatt.modules.workflow.requestApproval({
      ...administrator,
      principal: { ...administrator.principal, permissions: ['workflow.approval.request'] },
    }, { action, subjectId });
    if (!request.ok || !request.value[0]) throw new Error('Expected an approval request for the agreement version');
    return wyatt.modules.workflow.decideApprovalRequest({
      ...administrator,
      principal: { ...administrator.principal, id: this.businessApproverId, permissions: ['workflow.approval.decide'] },
    }, { requestId: request.value[0].requestId, decision: 'approved', reason: 'Reviewed the identified agreement version.' });
  }

  async sendApprovedEmployeeAgreement(
    employeeProfileId = this.employeeProfileId,
    authorized = true,
    agreementId = this.employeeAgreementId,
  ) {
    const { wyatt, employeeRecordOwnerContext: administrator } = this;
    if (!wyatt || !administrator || !agreementId || !employeeProfileId) throw new Error('Expected a reviewed employee agreement');
    return wyatt.modules.workforce.sendApprovedEmployeeAgreement({
      ...administrator,
      principal: { ...administrator.principal, permissions: authorized ? ['workforce.employee_agreement_terms.publish'] : [] },
    }, { agreementId, employeeProfileId });
  }

  async signEmployeeAgreement(
    signatureName: string,
    viewer: 'employee' | 'unlinked' | 'other_organization' = 'employee',
    agreementId = this.employeeAgreementId,
  ) {
    const { wyatt, context, employeeRecordOwnerContext } = this;
    if (!wyatt || !context || !employeeRecordOwnerContext || !agreementId) throw new Error('Expected a linked employee and agreement');
    const actor = viewer === 'unlinked' ? employeeRecordOwnerContext : context;
    return wyatt.modules.workforce.signEmployeeAgreement({
      ...actor,
      organizationId: viewer === 'other_organization' ? randomUUID() as ExecutionContext['organizationId'] : actor.organizationId,
    }, { agreementId, signatureName, intentToSign: true });
  }

  async readOwnEmployeeAgreementSignature(viewer: 'employee' | 'unlinked' = 'employee') {
    const { wyatt, context, employeeRecordOwnerContext, employeeAgreementId: agreementId } = this;
    if (!wyatt || !context || !employeeRecordOwnerContext || !agreementId) throw new Error('Expected a linked employee and agreement');
    return wyatt.modules.workforce.getOwnEmployeeAgreementSignature(viewer === 'unlinked' ? employeeRecordOwnerContext : context, { agreementId });
  }

  async declineEmployeeAgreement(viewer: 'employee' | 'unlinked' | 'other_organization' = 'employee') {
    const { wyatt, context, employeeRecordOwnerContext, employeeAgreementId: agreementId } = this;
    if (!wyatt || !context || !employeeRecordOwnerContext || !agreementId) throw new Error('Expected a linked employee and agreement');
    const actor = viewer === 'unlinked' ? employeeRecordOwnerContext : context;
    return wyatt.modules.workforce.declineEmployeeAgreement({
      ...actor,
      organizationId: viewer === 'other_organization' ? randomUUID() as ExecutionContext['organizationId'] : actor.organizationId,
    }, { agreementId });
  }

  async readOwnEmployeeAgreementDecline(viewer: 'employee' | 'unlinked' = 'employee') {
    const { wyatt, context, employeeRecordOwnerContext, employeeAgreementId: agreementId } = this;
    if (!wyatt || !context || !employeeRecordOwnerContext || !agreementId) throw new Error('Expected a linked employee and agreement');
    return wyatt.modules.workforce.getOwnEmployeeAgreementDecline(viewer === 'unlinked' ? employeeRecordOwnerContext : context, { agreementId });
  }

  readonly employeeSignatureAttemptId = randomUUID();

  async reportEmployeeAgreementSignatureFailure(
    failureCode: ReportEmployeeAgreementSignatureFailureInput['failureCode'],
    viewer: 'employee' | 'unlinked' | 'other_organization' = 'employee',
  ) {
    const { wyatt, context, employeeRecordOwnerContext, employeeAgreementId: agreementId, employeeSignatureAttemptId: attemptId } = this;
    if (!wyatt || !context || !employeeRecordOwnerContext || !agreementId) throw new Error('Expected a linked employee and agreement');
    const actor = viewer === 'unlinked' ? employeeRecordOwnerContext : context;
    return wyatt.modules.workforce.reportEmployeeAgreementSignatureFailure({
      ...actor,
      organizationId: viewer === 'other_organization' ? randomUUID() as ExecutionContext['organizationId'] : actor.organizationId,
    }, { agreementId, attemptId, failureCode });
  }

  async readOwnEmployeeAgreementSignatureFailure(viewer: 'employee' | 'unlinked' = 'employee') {
    const { wyatt, context, employeeRecordOwnerContext, employeeAgreementId: agreementId, employeeSignatureAttemptId: attemptId } = this;
    if (!wyatt || !context || !employeeRecordOwnerContext || !agreementId) throw new Error('Expected a linked employee and agreement');
    return wyatt.modules.workforce.getOwnEmployeeAgreementSignatureFailure(
      viewer === 'unlinked' ? employeeRecordOwnerContext : context, { agreementId, attemptId },
    );
  }

  get employeeAgreementResponseDeadline() {
    if (!this.employeeRecordOwnerContext) throw new Error('Expected an agreement administrator');
    const deadline = new Date(this.employeeRecordOwnerContext.now);
    deadline.setUTCDate(deadline.getUTCDate() + 7);
    return deadline.toISOString().slice(0, 10);
  }

  employeeAgreementAmendmentId?: string;

  async proposeEmployeeAgreementAmendment(proposedTerms: string, authorized = true) {
    const { wyatt, employeeRecordOwnerContext: administrator, employeeAgreementId: agreementId } = this;
    if (!wyatt || !administrator || !agreementId) throw new Error('Expected an employee agreement');
    const result = await wyatt.modules.workforce.proposeEmployeeAgreementAmendment({
      ...administrator,
      principal: { ...administrator.principal, permissions: authorized ? ['workforce.employee_agreement_amendment.propose'] : [] },
    }, { agreementId, proposedTerms });
    if (result.ok) this.employeeAgreementAmendmentId = result.value;
    return result;
  }

  async publishEmployeeAgreementAmendment(authorized = true) {
    const { wyatt, employeeRecordOwnerContext: administrator, employeeAgreementAmendmentId: amendmentId } = this;
    if (!wyatt || !administrator || !amendmentId) throw new Error('Expected an employee agreement amendment');
    return wyatt.modules.workforce.publishEmployeeAgreementAmendment({
      ...administrator,
      principal: { ...administrator.principal, permissions: authorized ? ['workforce.employee_agreement_amendment.publish'] : [] },
    }, { amendmentId });
  }

  async readOwnEmployeeAgreementAmendment(viewer: 'employee' | 'unlinked' | 'other_organization' = 'employee') {
    const { wyatt, context, employeeRecordOwnerContext, employeeAgreementAmendmentId: amendmentId } = this;
    if (!wyatt || !context || !employeeRecordOwnerContext || !amendmentId) throw new Error('Expected a linked employee and amendment');
    const actor = viewer === 'unlinked' ? employeeRecordOwnerContext : context;
    return wyatt.modules.workforce.getOwnEmployeeAgreementAmendment({
      ...actor,
      organizationId: viewer === 'other_organization' ? randomUUID() as ExecutionContext['organizationId'] : actor.organizationId,
    }, { amendmentId });
  }

  async reviewEmployeeWrittenParticulars(
    facts: Omit<ReviewEmployeeWrittenParticularsInput, 'agreementId'>,
    access: 'authorized' | 'unauthorized' | 'other_organization' = 'authorized',
  ) {
    const { wyatt, employeeRecordOwnerContext: administrator, employeeAgreementId: agreementId } = this;
    if (!wyatt || !administrator || !agreementId) throw new Error('Expected a recorded employee agreement draft');
    return wyatt.modules.workforce.reviewEmployeeWrittenParticulars({
      ...administrator,
      organizationId: access === 'other_organization' ? randomUUID() as ExecutionContext['organizationId'] : administrator.organizationId,
      principal: { ...administrator.principal, permissions: access === 'unauthorized' ? [] : ['workforce.employee_written_particulars.review'] },
    }, { agreementId, ...facts });
  }

  readonly employeeConcernContact = { principalId: randomUUID(), name: 'Independent People Operations intake' };
  private employeeManagerConcernId?: string;

  async designateEmployeeConcernContact(contactPrincipalId = this.employeeConcernContact.principalId) {
    const { wyatt, employeeRecordOwnerContext: administrator } = this;
    if (!wyatt || !administrator) throw new Error('Expected an employee relations administrator');
    return wyatt.modules.workforce.designateEmployeeConcernContact({
      ...administrator,
      principal: { ...administrator.principal, permissions: ['workforce.employee_concern_contact.designate'] },
    }, { contactPrincipalId, contactName: this.employeeConcernContact.name });
  }

  async submitEmployeeGrievance(description: string, evidence?: string) {
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected an employee reporter');
    return wyatt.modules.workforce.submitEmployeeGrievance(context, {
      contactPrincipalId: this.employeeConcernContact.principalId, description, evidence,
    });
  }

  async readEmployeeGrievance(grievanceId: string, viewer: 'contact' | 'manager' | 'other_organization' = 'contact', authorized = true) {
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected an employee relations fixture');
    return wyatt.modules.workforce.getEmployeeGrievanceForAssessment({
      ...context,
      organizationId: viewer === 'other_organization' ? randomUUID() as ExecutionContext['organizationId'] : context.organizationId,
      principal: {
        ...context.principal,
        id: (viewer === 'manager' ? this.employeeProfileDetails.managerId : this.employeeConcernContact.principalId) as ExecutionContext['principal']['id'],
        permissions: authorized ? ['workforce.employee_grievance.assess'] : [],
      },
    }, { grievanceId });
  }

  async prepareEmployeeOrientationAccounts() {
    await this.prepareOwnEmployeeProfile();
    const ownerUrl = process.env.DATABASE_OWNER_URL;
    if (!ownerUrl) throw new Error('Expected the service test database owner connection');
    await migrateModule(ownerUrl, 'talent', talentMigrations);
    const { wyatt, context: employee, employeeRecordOwnerContext: administrator } = this;
    if (!wyatt || !employee || !administrator) throw new Error('Expected linked employee orientation accounts');
    return { talent: wyatt.modules.talent, employee, administrator };
  }

  async preparePerformanceHandoffAccounts() {
    const accounts = await this.prepareEmployeeOrientationAccounts();
    if (!this.wyatt || !this.employeeProfileId) throw new Error('Expected a linked performance review profile');
    return { ...accounts, workforce: this.wyatt.modules.workforce, profileId: this.employeeProfileId };
  }

  async prepareStaffingReportAccounts() {
    await this.prepareOwnEmployeeProfile();
    const { wyatt, context: employee, employeeRecordOwnerContext: administrator } = this;
    if (!wyatt || !employee || !administrator) throw new Error('Expected staffing report accounts');
    return { workforce: wyatt.modules.workforce, employee, administrator };
  }

  async prepareEmployeePayStatementAccounts() {
    await this.prepareOwnEmployeeProfile();
    const ownerUrl = process.env.DATABASE_OWNER_URL;
    const { wyatt, context: employee, employeeRecordOwnerContext: administrator } = this;
    if (!ownerUrl || !wyatt || !employee || !administrator) throw new Error('Expected linked employee pay statement accounts');
    await migrateModule(ownerUrl, 'finance', financeMigrations);
    return { finance: wyatt.modules.finance, employee, administrator };
  }

  async prepareEmployeeOnboardingAccounts() {
    await this.prepareOwnEmployeeProfile();
    const ownerUrl = process.env.DATABASE_OWNER_URL;
    if (!ownerUrl) throw new Error('Expected the service test database owner connection');
    await migrateModule(ownerUrl, 'onboarding', onboardingMigrations);
    const { wyatt, context: employee, employeeRecordOwnerContext: administrator } = this;
    if (!wyatt || !employee || !administrator) throw new Error('Expected linked employee onboarding accounts');
    return { onboarding: wyatt.modules.onboarding, workflow: wyatt.modules.workflow, employee, administrator };
  }

  async prepareJoinerAccess() {
    await this.prepareOwnEmployeeProfile();
    const ownerUrl = process.env.DATABASE_OWNER_URL;
    if (!ownerUrl) throw new Error('Expected the service test database owner connection');
    await migrateModule(ownerUrl, 'access', accessMigrations);
    const { wyatt, context: joiner } = this;
    if (!wyatt || !joiner) throw new Error('Expected a linked joiner account');
    return { access: wyatt.modules.access, joiner };
  }

  async prepareContractorCommercialTermsAccounts() {
    const { administrator, contractor } = await this.prepareContractorDetailAccounts();
    const { wyatt } = this;
    const ownerUrl = process.env.DATABASE_OWNER_URL;
    if (!wyatt || !ownerUrl) throw new Error('Expected linked contractor payment accounts');
    await migrateModule(ownerUrl, 'finance', financeMigrations);
    return { finance: wyatt.modules.finance, administrator, contractor };
  }

  async prepareContractorDetailAccounts() {
    await this.confirmContractorEngagementDetails();
    await this.createContractorProfile();
    const linked = await this.linkContractorAccount();
    const { wyatt, context: administrator, contractorProfileId } = this;
    if (!linked.ok || !wyatt || !administrator || !contractorProfileId) throw new Error('Expected the linked contractor account');
    const contractor = {
      ...administrator,
      principal: { ...administrator.principal, id: this.contractorPrincipalId, permissions: [] },
    };
    return { workforce: wyatt.modules.workforce, contractorProfileId, administrator, contractor };
  }

  async prepareContractorEngagementAccess() {
    const { access, joiner: administrator } = await this.prepareJoinerAccess();
    await this.confirmContractorEngagementDetails();
    await this.createContractorProfile();
    const linked = await this.linkContractorAccount();
    if (!linked.ok) throw new Error('Expected a linked contractor account');
    const contractor = {
      ...administrator,
      principal: { ...administrator.principal, id: this.contractorPrincipalId, permissions: [] },
    };
    return { access, administrator, contractor };
  }

  employeeRelationsActors() {
    const { wyatt, context: employee } = this;
    if (!wyatt || !employee) throw new Error('Expected an employee relations fixture');
    const assessor = {
      ...employee,
      principal: {
        ...employee.principal,
        id: this.employeeConcernContact.principalId as ExecutionContext['principal']['id'],
        permissions: ['workforce.employee_grievance.assess'],
      },
    };
    return { workforce: wyatt.modules.workforce, employee, assessor };
  }

  async prepareReportingLineContact(principalId: string) {
    const { wyatt, employeeRecordOwnerContext: administrator } = this;
    if (!wyatt || !administrator) throw new Error('Expected an employee relations administrator');
    const profile = await wyatt.modules.workforce.createEmployeeProfile(administrator, {
      ...this.employeeProfileDetails, personId: randomUUID(),
    });
    if (!profile.ok) throw new Error('Expected a reporting-line employee profile');
    return wyatt.modules.workforce.linkEmployeeProfileAccount(administrator, {
      employeeProfileId: profile.value.id,
      employeePrincipalId: principalId,
    });
  }

  async submitEmployeeManagerConcern(concernText: string, contactPrincipalId = this.employeeConcernContact.principalId) {
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected an employee reporter');
    const result = await wyatt.modules.workforce.submitEmployeeManagerConcern(context, { concernText, contactPrincipalId });
    if (result.ok) this.employeeManagerConcernId = result.value;
    return result;
  }

  async addEmployeeManagerConcernEvidence(message: string, actor: 'employee' | 'manager' | 'other_organization' = 'employee') {
    const { wyatt, context, employeeManagerConcernId: concernId } = this;
    if (!wyatt || !context || !concernId) throw new Error('Expected a reported concern');
    return wyatt.modules.workforce.addEmployeeManagerConcernEvidence({
      ...context,
      organizationId: actor === 'other_organization' ? randomUUID() as ExecutionContext['organizationId'] : context.organizationId,
      principal: {
        ...context.principal,
        id: actor === 'manager' ? this.employeeProfileDetails.managerId as ExecutionContext['principal']['id'] : context.principal.id,
      },
    }, { concernId, message });
  }

  async readOwnEmployeeManagerConcern(viewer: 'employee' | 'manager' = 'employee') {
    const { wyatt, context, employeeManagerConcernId: concernId } = this;
    if (!wyatt || !context || !concernId) throw new Error('Expected a reported concern');
    return wyatt.modules.workforce.getOwnEmployeeManagerConcern({
      ...context,
      principal: {
        ...context.principal,
        id: viewer === 'manager' ? this.employeeProfileDetails.managerId as ExecutionContext['principal']['id'] : context.principal.id,
      },
    }, { concernId });
  }

  async reportPossibleRetaliation(description: string, actor: 'employee' | 'manager' = 'employee') {
    const { wyatt, context, employeeManagerConcernId: concernId } = this;
    if (!wyatt || !context || !concernId) throw new Error('Expected a reported concern');
    return wyatt.modules.workforce.reportPossibleRetaliation({
      ...context,
      principal: {
        ...context.principal,
        id: actor === 'manager' ? this.employeeProfileDetails.managerId as ExecutionContext['principal']['id'] : context.principal.id,
      },
    }, { concernId, description });
  }

  async listRetaliationReports(viewer: 'contact' | 'manager' | 'other_organization' = 'contact', authorized = true) {
    const { wyatt, employeeManagerConcernId: concernId } = this;
    if (!wyatt || !concernId) throw new Error('Expected a reported concern');
    return wyatt.modules.workforce.listRetaliationReportsForAssessment(this.employeeConcernTriageContext(viewer, authorized), { concernId });
  }

  async readEmployeeManagerConcernForTriage(viewer: 'contact' | 'manager' | 'other_organization' = 'contact', authorized = true) {
    const { wyatt, employeeManagerConcernId: concernId } = this;
    if (!wyatt || !concernId) throw new Error('Expected a reported concern');
    return wyatt.modules.workforce.getEmployeeManagerConcernForTriage(this.employeeConcernTriageContext(viewer, authorized), { concernId });
  }

  private employeeConcernTriageContext(viewer: 'contact' | 'manager' | 'other_organization', authorized: boolean): ExecutionContext {
    const { context } = this;
    if (!context) throw new Error('Expected an employee relations fixture');
    return {
      ...context,
      organizationId: viewer === 'other_organization' ? randomUUID() as ExecutionContext['organizationId'] : context.organizationId,
      principal: {
        ...context.principal,
        id: (viewer === 'manager' ? this.employeeProfileDetails.managerId : this.employeeConcernContact.principalId) as ExecutionContext['principal']['id'],
        permissions: authorized ? ['workforce.employee_manager_concern.triage'] : [],
      },
    };
  }

  get employeeProfileId(): string | undefined {
    return this.employeeProfileValue?.id;
  }
  async prepareOwnEmployeeProfile(): Promise<void> {
    await this.prepareEmployeeAccountLink();
    const administratorContext = this.context;
    if (!administratorContext || !this.targetEmployeePrincipalId) {
      throw new Error('Given step must create and link the employee profile first');
    }
    this.employeeRecordOwnerContext = administratorContext;
    await this.linkEmployeeAccountToProfile();
    if (!this.employeeAccountLinkCommandResult?.ok) {
      throw new Error('Given step must link the employee account before self-profile review');
    }
    this.context = {
      ...administratorContext,
      principal: {
        id: this.targetEmployeePrincipalId,
        kind: 'user',
        permissions: [],
      },
    };
  }

  async reviewOwnEmployeeProfile(): Promise<void> {
    if (!this.wyatt || !this.context) throw new Error('Given step must link the employee account before profile review');
    this.employeeOwnProfileCommandResult = await this.wyatt.modules.workforce.getOwnEmployeeProfile(this.context, {});
  }

  get employeeOwnProfileResult(): Result<unknown> | undefined {
    return this.employeeOwnProfileCommandResult;
  }

  employeeEnrollmentId?: string;
  retirementEnrollment = false;
  dependentEvidenceRequirement?: string;
  dependentEvidenceIds?: readonly [string, string];

  get enrollmentTerms() {
    if (!this.context) throw new Error('Expected a linked employee');
    const cutoff = new Date(this.context.now);
    cutoff.setUTCDate(cutoff.getUTCDate() + 14);
    return {
      planName: this.retirementEnrollment ? 'Example U.S. Retirement Plan' : 'Example Dental Plan',
      planDocumentReference: this.retirementEnrollment ? 'Retirement plan terms, revision 2026-A' : 'Dental plan terms, revision 2026-A',
      eligibilityTerms: 'Available to employees assigned to this plan under section 2.',
      options: this.retirementEnrollment ? [
        { code: 'salary_deferral', label: 'Salary deferral participation', coverageDescription: 'Participation under the published retirement plan terms.' },
      ] : [
        { code: 'individual', label: 'Employee only', coverageDescription: 'Employee dental benefits as described in section 4.' },
        { code: 'waive', label: 'Waive election', coverageDescription: 'No dental coverage is elected.' },
        ...(this.dependentEvidenceRequirement ? [{
          code: 'dependent', label: 'Employee and dependent',
          coverageDescription: 'Dependent dental benefits as described in section 6.',
          dependentEvidenceRequirement: this.dependentEvidenceRequirement,
        }] : []),
      ],
      opensOn: this.context.now.toISOString().slice(0, 10),
      electionDeadline: cutoff.toISOString().slice(0, 10),
    };
  }

  async publishOwnEmployeeEnrollment(authorized = true, reversedDates = false, confirmationRequired?: boolean, lateElectionPolicy?: 'closed' | 'exception_review', lifeEventRules?: typeof this.enrollmentLifeEventRules) {
    const { wyatt, employeeRecordOwnerContext, employeeProfileId, enrollmentTerms } = this;
    if (!wyatt || !employeeRecordOwnerContext || !employeeProfileId) throw new Error('Expected a linked employee');
    return wyatt.modules.workforce.publishEmployeeEnrollment({
      ...employeeRecordOwnerContext,
      principal: {
        ...employeeRecordOwnerContext.principal,
        permissions: authorized ? ['workforce.employee_enrollment.publish'] : [],
      },
    }, {
      ...enrollmentTerms, employeeProfileId, lifeEventRules,
      electionTerms: confirmationRequired === undefined ? undefined : {
        effectiveOn: this.employeeElectionEffectiveOn, confirmationRequired, lateElectionPolicy,
      },
      opensOn: reversedDates ? enrollmentTerms.electionDeadline : enrollmentTerms.opensOn,
      electionDeadline: reversedDates ? enrollmentTerms.opensOn : enrollmentTerms.electionDeadline,
    });
  }

  planAmendmentAttempt?: Awaited<ReturnType<WorkforceScenario['publishAmendedEnrollmentTerms']>>;

  async publishAmendedEnrollmentTerms(canAmend: boolean, amendsEnrollmentId = this.employeeEnrollmentId) {
    const { wyatt, employeeRecordOwnerContext, employeeProfileId, enrollmentTerms } = this;
    if (!wyatt || !employeeRecordOwnerContext || !employeeProfileId || !amendsEnrollmentId) {
      throw new Error('Expected an existing enrollment offer');
    }
    return wyatt.modules.workforce.publishEmployeeEnrollment({
      ...employeeRecordOwnerContext,
      principal: {
        ...employeeRecordOwnerContext.principal,
        permissions: [
          'workforce.employee_enrollment.publish',
          ...(canAmend ? ['workforce.employee_enrollment.amend_plan_terms'] : []),
        ],
      },
    }, {
      ...enrollmentTerms, employeeProfileId, amendsEnrollmentId,
      planDocumentReference: 'Dental plan terms, revision 2026-B',
      eligibilityTerms: 'Employees assigned to the plan after the new waiting period.',
    });
  }

  async readOwnEmployeeEnrollment(viewer: 'employee' | 'unlinked' | 'other_organization' = 'employee', employeeEnrollmentId = this.employeeEnrollmentId) {
    const { wyatt, context, employeeRecordOwnerContext } = this;
    if (!wyatt || !context || !employeeRecordOwnerContext || !employeeEnrollmentId) throw new Error('Expected an enrollment offer');
    return wyatt.modules.workforce.getOwnEmployeeEnrollment({
      ...(viewer === 'unlinked' ? employeeRecordOwnerContext : context),
      organizationId: viewer === 'other_organization' ? randomUUID() as ExecutionContext['organizationId'] : context.organizationId,
    }, { enrollmentId: employeeEnrollmentId });
  }

  employeeElectionId?: string;

  get employeeElectionEffectiveOn() {
    if (!this.context) throw new Error('Expected an employee enrollment');
    const effectiveDate = new Date(this.context.now);
    effectiveDate.setUTCDate(effectiveDate.getUTCDate() + 30);
    return effectiveDate.toISOString().slice(0, 10);
  }

  async submitOwnEmployeeEnrollmentElection(
    optionCode: string,
    enrollmentId = this.employeeEnrollmentId,
    dayOffset = 0,
    owner = true,
  ) {
    const { wyatt, context, employeeRecordOwnerContext } = this;
    if (!wyatt || !context || !employeeRecordOwnerContext || !enrollmentId) throw new Error('Expected an employee enrollment');
    const now = new Date(context.now);
    now.setUTCDate(now.getUTCDate() + dayOffset);
    return wyatt.modules.workforce.submitEmployeeEnrollmentElection({
      ...(owner ? context : employeeRecordOwnerContext), now,
    }, { enrollmentId, optionCode });
  }

  lateExceptionEnrollmentId?: string;

  async readOwnEmployeeEnrollmentElection(owner = true, dayOffset = 0) {
    const { wyatt, context, employeeRecordOwnerContext, employeeElectionId } = this;
    if (!wyatt || !context || !employeeRecordOwnerContext || !employeeElectionId) throw new Error('Expected a submitted election');
    const now = new Date(context.now);
    now.setUTCDate(now.getUTCDate() + dayOffset);
    return wyatt.modules.workforce.getOwnEmployeeEnrollmentElection({ ...(owner ? context : employeeRecordOwnerContext), now }, {
      electionId: employeeElectionId,
    });
  }

  enrollmentLifeEventReportId?: string;
  readonly enrollmentLifeEventRules = [{
    eventCode: 'marriage',
    reportingWindowDays: 30,
    evidenceRequirements: ['Marriage documentation required by section 5 of the plan'],
  }];

  get enrollmentLifeEventDate() {
    if (!this.context) throw new Error('Expected an employee enrollment');
    const date = new Date(this.context.now);
    date.setUTCDate(date.getUTCDate() - 5);
    return date.toISOString().slice(0, 10);
  }

  async reportOwnEnrollmentLifeEvent(eventCode: string, occurredOn = this.enrollmentLifeEventDate, owner = true) {
    const { wyatt, context, employeeRecordOwnerContext, employeeEnrollmentId } = this;
    if (!wyatt || !context || !employeeRecordOwnerContext || !employeeEnrollmentId) throw new Error('Expected an employee enrollment');
    return wyatt.modules.workforce.reportEmployeeEnrollmentLifeEvent(
      owner ? context : employeeRecordOwnerContext, { enrollmentId: employeeEnrollmentId, eventCode, occurredOn },
    );
  }

  async readOwnEnrollmentLifeEvent(owner = true) {
    const { wyatt, context, employeeRecordOwnerContext, enrollmentLifeEventReportId } = this;
    if (!wyatt || !context || !employeeRecordOwnerContext || !enrollmentLifeEventReportId) throw new Error('Expected a life event report');
    return wyatt.modules.workforce.getOwnEmployeeEnrollmentLifeEvent(owner ? context : employeeRecordOwnerContext, {
      reportId: enrollmentLifeEventReportId,
    });
  }

  dependentEvidenceUnderReviewId?: string;

  async prepareDependentEnrollmentElection() {
    await this.prepareOwnEmployeeProfile();
    this.dependentEvidenceRequirement = 'Declare the dependent relationship and the relationship start date.';
    const published = await this.publishOwnEmployeeEnrollment(true, false, false);
    if (!published.ok) throw new Error('Expected a published dependent option');
    this.employeeEnrollmentId = published.value;
    const election = await this.submitOwnEmployeeEnrollmentElection('dependent');
    if (!election.ok || election.value.status !== 'pending_confirmation') throw new Error('Expected a dependent election awaiting confirmation');
    this.employeeElectionId = election.value.electionId;
  }

  async submitDependentEnrollmentEvidence(declaration: string, owner = true) {
    const { wyatt, context, employeeRecordOwnerContext, employeeElectionId } = this;
    if (!wyatt || !context || !employeeRecordOwnerContext || !employeeElectionId) throw new Error('Expected a submitted election');
    return wyatt.modules.workforce.submitDependentEligibilityEvidence(owner ? context : employeeRecordOwnerContext, {
      electionId: employeeElectionId, declaration,
    });
  }

  async readOwnDependentEvidence(evidenceId: string, owner = true) {
    const { wyatt, context, employeeRecordOwnerContext } = this;
    if (!wyatt || !context || !employeeRecordOwnerContext) throw new Error('Expected a linked employee');
    return wyatt.modules.workforce.getOwnDependentEligibilityEvidence(owner ? context : employeeRecordOwnerContext, { evidenceId });
  }

  async getDependentEvidenceForReview(evidenceId: string, authorized: boolean | 'progress' = true, sameOrganization = true) {
    if (!this.wyatt) throw new Error('Expected an employee record owner');
    const reviewer = this.dependentEvidenceReviewer(authorized === true);
    return this.wyatt.modules.workforce.getDependentEligibilityEvidenceForReview({
      ...reviewer,
      principal: {
        ...reviewer.principal,
        permissions: authorized === 'progress' ? ['workforce.dependent_eligibility_evidence.progress.read'] : reviewer.principal.permissions,
      },
      organizationId: sameOrganization ? reviewer.organizationId : randomUUID() as ExecutionContext['organizationId'],
    }, { evidenceId });
  }

  async getDependentEvidenceProgress(evidenceId: string, access: 'progress' | 'review' | 'other_organization' = 'progress') {
    if (!this.wyatt) throw new Error('Expected an employee record owner');
    const person = this.dependentEvidenceReviewer(access === 'review');
    return this.wyatt.modules.workforce.getDependentEligibilityEvidenceProgress({
      ...person,
      principal: {
        ...person.principal,
        permissions: access === 'review' ? person.principal.permissions : ['workforce.dependent_eligibility_evidence.progress.read'],
      },
      organizationId: access === 'other_organization' ? randomUUID() as ExecutionContext['organizationId'] : person.organizationId,
    }, { evidenceId });
  }

  async reviewDependentEvidence(evidenceId: string, outcome: 'accepted' | 'needs_more_information', reason: string, authorized = true) {
    if (!this.wyatt) throw new Error('Expected an employee record owner');
    return this.wyatt.modules.workforce.reviewDependentEligibilityEvidence(this.dependentEvidenceReviewer(authorized), { evidenceId, outcome, reason });
  }

  private dependentEvidenceReviewer(authorized: boolean): ExecutionContext {
    const context = this.employeeRecordOwnerContext;
    if (!this.wyatt || !context) throw new Error('Expected an employee record owner');
    return {
      ...context,
      principal: { ...context.principal, permissions: authorized ? ['workforce.dependent_eligibility_evidence.review'] : [] },
    };
  }

  async requestEmployeeElectionCorrection(requiredInformation: string, responseDeadline?: string, authorized = true) {
    const { wyatt, employeeRecordOwnerContext, employeeElectionId } = this;
    if (!wyatt || !employeeRecordOwnerContext || !employeeElectionId) throw new Error('Expected an election to review');
    return wyatt.modules.workforce.requestEmployeeEnrollmentElectionCorrection({
      ...employeeRecordOwnerContext,
      principal: {
        ...employeeRecordOwnerContext.principal,
        permissions: authorized ? ['workforce.employee_enrollment.correction.request'] : [],
      },
    }, { electionId: employeeElectionId, requiredInformation, responseDeadline });
  }

  async readOwnEmployeeElectionCorrection(owner = true) {
    const { wyatt, context, employeeRecordOwnerContext, employeeElectionId } = this;
    if (!wyatt || !context || !employeeRecordOwnerContext || !employeeElectionId) throw new Error('Expected a submitted election');
    return wyatt.modules.workforce.getOwnEmployeeEnrollmentElectionCorrection(owner ? context : employeeRecordOwnerContext, {
      electionId: employeeElectionId,
    });
  }

  async prepareRetirementEnrollment() {
    await this.prepareOwnEmployeeProfile();
    this.retirementEnrollment = true;
    const offer = await this.publishOwnEmployeeEnrollment(true, false, false);
    if (!offer.ok) throw new Error('Expected a U.S. retirement plan offer');
    this.employeeEnrollmentId = offer.value;
    const election = await this.submitOwnEmployeeEnrollmentElection('salary_deferral');
    if (!election.ok) throw new Error('Expected a recorded retirement election');
    this.employeeElectionId = election.value.electionId;
  }

  readonly retirementDeferralPolicyReference = 'U.S. retirement plan administrator limits, 2026-A';

  async registerRetirementDeferralTerms(authorized = true) {
    const { wyatt, employeeRecordOwnerContext, employeeElectionId } = this;
    if (!wyatt || !employeeRecordOwnerContext || !employeeElectionId) throw new Error('Expected a retirement election');
    return wyatt.modules.workforce.registerRetirementDeferralTerms({
      ...employeeRecordOwnerContext,
      principal: {
        ...employeeRecordOwnerContext.principal,
        permissions: authorized ? ['workforce.retirement_deferral.terms.register'] : [],
      },
    }, {
      electionId: employeeElectionId, effectivePayrollDate: this.employeeElectionEffectiveOn,
      maxRateBasisPoints: 600, taxTreatment: 'pre_tax', policyReference: this.retirementDeferralPolicyReference,
    });
  }

  async submitOwnRetirementDeferralChange(rateBasisPoints: number, taxTreatment: 'pre_tax' | 'roth' = 'pre_tax') {
    const { wyatt, context, employeeElectionId } = this;
    if (!wyatt || !context || !employeeElectionId) throw new Error('Expected a retirement election');
    return wyatt.modules.workforce.submitRetirementDeferralChange(context, {
      electionId: employeeElectionId, effectivePayrollDate: this.employeeElectionEffectiveOn, rateBasisPoints, taxTreatment,
    });
  }

  async readOwnRetirementDeferralChange(owner = true) {
    const { wyatt, context, employeeRecordOwnerContext, employeeElectionId } = this;
    if (!wyatt || !context || !employeeRecordOwnerContext || !employeeElectionId) throw new Error('Expected a retirement election');
    return wyatt.modules.workforce.getOwnRetirementDeferralChange(owner ? context : employeeRecordOwnerContext, {
      electionId: employeeElectionId, effectivePayrollDate: this.employeeElectionEffectiveOn,
    });
  }

  private ownBenefitEvidenceId?: string;
  private otherBenefitRecords?: { enrollmentId: string; electionId: string; evidenceId: string };

  async preparePrivateBenefitInformation() {
    await this.prepareOwnEmployeeProfile();
    const { wyatt, context, employeeRecordOwnerContext } = this;
    if (!wyatt || !context || !employeeRecordOwnerContext) throw new Error('Expected a linked employee and administrator');

    this.dependentEvidenceRequirement = 'Declare the dependent relationship.';
    const offer = await this.publishOwnEmployeeEnrollment(true, false, false);
    if (!offer.ok) throw new Error('Expected the employee enrollment offer');
    this.employeeEnrollmentId = offer.value;
    const election = await this.submitOwnEmployeeEnrollmentElection('dependent');
    if (!election.ok) throw new Error('Expected the employee election');
    this.employeeElectionId = election.value.electionId;
    const evidence = await this.submitDependentEnrollmentEvidence('Own dependent declaration');
    if (!evidence.ok) throw new Error('Expected the employee evidence');
    this.ownBenefitEvidenceId = evidence.value.evidenceId;

    const otherEmployee = await wyatt.modules.workforce.createEmployeeProfile(employeeRecordOwnerContext, {
      ...this.employeeProfileDetails, personId: randomUUID(),
    });
    if (!otherEmployee.ok || typeof otherEmployee.value !== 'object' || !otherEmployee.value || !('id' in otherEmployee.value)) {
      throw new Error('Expected another employee profile');
    }
    const employeeProfileId = otherEmployee.value.id as string;
    const employeePrincipalId = randomUUID() as ExecutionContext['principal']['id'];
    const linked = await wyatt.modules.workforce.linkEmployeeProfileAccount(employeeRecordOwnerContext, {
      employeeProfileId, employeePrincipalId,
    });
    if (!linked.ok) throw new Error('Expected a separate employee account link');

    const published = await wyatt.modules.workforce.publishEmployeeEnrollment({
      ...employeeRecordOwnerContext,
      principal: { ...employeeRecordOwnerContext.principal, permissions: ['workforce.employee_enrollment.publish'] },
    }, {
      ...this.enrollmentTerms, planName: 'Other employee plan', employeeProfileId,
      electionTerms: { effectiveOn: this.employeeElectionEffectiveOn, confirmationRequired: true },
    });
    if (!published.ok) throw new Error('Expected the other employee enrollment offer');
    const otherContext: ExecutionContext = {
      ...context, principal: { id: employeePrincipalId, kind: 'user', permissions: [] },
    };
    const otherElection = await wyatt.modules.workforce.submitEmployeeEnrollmentElection(otherContext, {
      enrollmentId: published.value, optionCode: 'dependent',
    });
    if (!otherElection.ok) throw new Error('Expected the other employee election');
    const otherEvidence = await wyatt.modules.workforce.submitDependentEligibilityEvidence(otherContext, {
      electionId: otherElection.value.electionId, declaration: 'Other employee dependent declaration',
    });
    if (!otherEvidence.ok) throw new Error('Expected the other employee evidence');
    this.otherBenefitRecords = {
      enrollmentId: published.value, electionId: otherElection.value.electionId, evidenceId: otherEvidence.value.evidenceId,
    };
  }

  async readBenefitInformation(requestOtherEmployeesRecords = false) {
    const { wyatt, context, employeeEnrollmentId, employeeElectionId, ownBenefitEvidenceId, otherBenefitRecords } = this;
    if (!wyatt || !context || !employeeEnrollmentId || !employeeElectionId || !ownBenefitEvidenceId || !otherBenefitRecords) {
      throw new Error('Expected both employees to have benefit records');
    }
    const requested = requestOtherEmployeesRecords ? otherBenefitRecords : {
      enrollmentId: employeeEnrollmentId, electionId: employeeElectionId, evidenceId: ownBenefitEvidenceId,
    };
    return {
      enrollment: await wyatt.modules.workforce.getOwnEmployeeEnrollment(context, { enrollmentId: requested.enrollmentId }),
      election: await wyatt.modules.workforce.getOwnEmployeeEnrollmentElection(context, { electionId: requested.electionId }),
      evidence: await wyatt.modules.workforce.getOwnDependentEligibilityEvidence(context, { evidenceId: requested.evidenceId }),
      reviewerEvidence: await wyatt.modules.workforce.getDependentEligibilityEvidenceForReview(context, { evidenceId: requested.evidenceId }),
    };
  }

  retirementWithholdingId?: string;

  get retirementPayrollPeriod() {
    const end = new Date(this.employeeElectionEffectiveOn);
    const start = new Date(end);
    start.setUTCDate(start.getUTCDate() - 13);
    return { periodStart: start.toISOString().slice(0, 10), periodEnd: end.toISOString().slice(0, 10) };
  }

  get retirementWithheldAt() {
    return new Date(`${this.employeeElectionEffectiveOn}T09:00:00.000Z`);
  }

  get retirementSegregationReadyAt() {
    return new Date(`${this.employeeElectionEffectiveOn}T15:00:00.000Z`);
  }

  async recordRetirementWithholding(authorized = true) {
    const { wyatt, employeeElectionId } = this;
    if (!wyatt || !employeeElectionId) throw new Error('Expected a retirement election');
    return wyatt.modules.workforce.recordRetirementWithholding({
      ...this.benefitDeductionActor(authorized ? 'workforce.retirement_withholding.record' : undefined),
      now: this.retirementWithheldAt,
    }, {
      electionId: employeeElectionId, effectivePayrollDate: this.employeeElectionEffectiveOn,
      ...this.retirementPayrollPeriod, payrollReference: 'PAY-DEFERRAL-001', amountMinor: 12_500,
      segregationReadyAt: this.retirementSegregationReadyAt.toISOString(),
    });
  }

  async recordRetirementDeposit(amountMinor = 12_500, depositedAt = this.retirementSegregationReadyAt) {
    const { wyatt, retirementWithholdingId } = this;
    if (!wyatt || !retirementWithholdingId) throw new Error('Expected a recorded withholding');
    return wyatt.modules.workforce.recordRetirementDeposit({
      ...this.benefitDeductionActor('workforce.retirement_deposit.record'), now: this.retirementSegregationReadyAt,
    }, { withholdingId: retirementWithholdingId, depositReference: 'DEPOSIT-001', amountMinor, depositedAt: depositedAt.toISOString() });
  }

  async readRetirementContribution(authorized = true) {
    const { wyatt, retirementWithholdingId } = this;
    if (!wyatt || !retirementWithholdingId) throw new Error('Expected a recorded withholding');
    return wyatt.modules.workforce.getRetirementContribution({
      ...this.benefitDeductionActor(authorized ? 'workforce.retirement_deposit.read' : undefined),
      now: this.retirementSegregationReadyAt,
    }, { withholdingId: retirementWithholdingId });
  }

  readonly retirementInvestigatorId = randomUUID() as ExecutionContext['principal']['id'];

  async openRetirementContributionDiscrepancy(observedAmountMinor: number | null) {
    const { wyatt, retirementWithholdingId } = this;
    if (!wyatt || !retirementWithholdingId) throw new Error('Expected a recorded withholding');
    return wyatt.modules.workforce.openRetirementContributionDiscrepancy(this.retirementReconciler(false), {
      withholdingId: retirementWithholdingId, observedAmountMinor,
      observationReference: 'PLAN-STATEMENT-001', investigatorPrincipalId: this.retirementInvestigatorId,
    });
  }

  async readRetirementContributionDiscrepancy() {
    const { wyatt, retirementWithholdingId } = this;
    if (!wyatt || !retirementWithholdingId) throw new Error('Expected a recorded withholding');
    return wyatt.modules.workforce.getRetirementContributionDiscrepancy(this.retirementReconciler(false), {
      withholdingId: retirementWithholdingId,
    });
  }

  async confirmRetirementContributionCorrection(assigned = true) {
    const { wyatt, retirementWithholdingId } = this;
    if (!wyatt || !retirementWithholdingId) throw new Error('Expected a recorded withholding');
    return wyatt.modules.workforce.confirmRetirementContributionCorrection(this.retirementReconciler(assigned), {
      withholdingId: retirementWithholdingId,
    });
  }

  private retirementReconciler(assigned: boolean): ExecutionContext {
    const actor = this.benefitDeductionActor('workforce.retirement_deposit.reconcile');
    return {
      ...actor, now: this.retirementSegregationReadyAt,
      principal: { ...actor.principal, id: assigned ? this.retirementInvestigatorId : actor.principal.id },
    };
  }

  async readOwnRetirementCorrection(owner = true) {
    const { wyatt, context, employeeRecordOwnerContext, retirementWithholdingId } = this;
    if (!wyatt || !context || !employeeRecordOwnerContext || !retirementWithholdingId) throw new Error('Expected a recorded withholding');
    return wyatt.modules.workforce.getOwnRetirementContributionCorrection({
      ...(owner ? context : employeeRecordOwnerContext), now: this.retirementSegregationReadyAt,
    }, { withholdingId: retirementWithholdingId });
  }

  benefitDeductionInstructionId?: string;

  benefitDeductionPeriod(offset = 0) {
    const date = new Date(this.employeeElectionEffectiveOn);
    date.setUTCDate(date.getUTCDate() + offset);
    const payDate = date.toISOString().slice(0, 10);
    return { periodStart: payDate, periodEnd: payDate };
  }

  async authorizeBenefitDeduction(authorized = true) {
    const { wyatt, employeeElectionId } = this;
    if (!wyatt || !employeeElectionId) throw new Error('Expected a recorded benefit election');
    return wyatt.modules.workforce.authorizeBenefitDeduction(
      this.benefitDeductionActor(authorized ? 'workforce.benefit_deduction.authorize' : undefined),
      { electionId: employeeElectionId, effectiveOn: this.employeeElectionEffectiveOn, amountMinor: 1250, currency: 'USD' },
    );
  }

  async applyBenefitDeduction(offset = 0, authorized = true) {
    const { wyatt, benefitDeductionInstructionId } = this;
    if (!wyatt || !benefitDeductionInstructionId) throw new Error('Expected an authorized benefit deduction');
    return wyatt.modules.workforce.applyBenefitDeduction(
      this.benefitDeductionActor(authorized ? 'workforce.benefit_deduction.apply' : undefined),
      { instructionId: benefitDeductionInstructionId, ...this.benefitDeductionPeriod(offset) },
    );
  }

  async readBenefitDeductionResult(offset = 0, authorized = true) {
    const { wyatt, benefitDeductionInstructionId } = this;
    if (!wyatt || !benefitDeductionInstructionId) throw new Error('Expected an authorized benefit deduction');
    return wyatt.modules.workforce.getBenefitDeductionResult(
      this.benefitDeductionActor(authorized ? 'workforce.benefit_deduction.read' : undefined),
      { instructionId: benefitDeductionInstructionId, ...this.benefitDeductionPeriod(offset) },
    );
  }

  async reconcileBenefitDeduction(
    observed: { amountMinor: number; currency: string; postedOn?: string } | null,
    options: { authorized?: boolean; dayOffset?: number; processor?: 'employer' | 'provider'; processed?: boolean } = {},
  ) {
    const { wyatt, benefitDeductionInstructionId } = this;
    if (!wyatt || !benefitDeductionInstructionId) throw new Error('Expected an authorized benefit deduction');
    const { authorized = true, dayOffset = 0, processor = 'provider', processed = Boolean(observed?.postedOn) } = options;
    const actor = this.benefitDeductionActor(authorized ? 'workforce.benefit_deduction.reconcile' : undefined);
    const now = new Date(this.benefitDeductionPeriod(dayOffset).periodEnd + 'T12:00:00.000Z');
    return wyatt.modules.workforce.reconcileBenefitDeduction({ ...actor, now }, {
      instructionId: benefitDeductionInstructionId, ...this.benefitDeductionPeriod(),
      payrollCutoff: this.benefitDeductionPeriod().periodEnd, processor, observed,
      processingStatus: processed ? 'processed' : 'preparing',
    });
  }

  async readOwnBenefitDeductionHolds(viewer: 'owner' | 'other' | 'without_permission' = 'owner') {
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected a benefit administrator');
    const reviewer = this.benefitDeductionActor(viewer === 'without_permission' ? undefined : 'workforce.benefit_deduction.authorize');
    return wyatt.modules.workforce.listOwnBenefitDeductionHolds({
      ...reviewer,
      principal: { ...reviewer.principal, id: viewer === 'other' ? context.principal.id : reviewer.principal.id },
    }, {});
  }

  get benefitDeductionOwnerId() {
    return this.benefitDeductionActor().principal.id;
  }

  private benefitDeductionActor(permission?: string): ExecutionContext {
    const context = this.employeeRecordOwnerContext;
    if (!context) throw new Error('Expected a benefit administrator');
    return { ...context, principal: { ...context.principal, permissions: permission ? [permission] : [] } };
  }

  benefitEligibilityStatusChangeId?: string;
  readonly benefitEligibilityRationale = 'The plan limits this election to active employees under section 2.';

  async prepareBenefitEligibilityReview() {
    await this.prepareOwnEmployeeProfile();
    const offer = await this.publishOwnEmployeeEnrollment();
    if (!offer.ok) throw new Error('Expected a governing benefit plan');
    this.employeeEnrollmentId = offer.value;
    const { wyatt, employeeProfileId } = this;
    if (!wyatt || !employeeProfileId) throw new Error('Expected the employee profile');
    const change = await wyatt.modules.workforce.recordEmployeeProfileStatusChange(
      this.benefitDeductionActor(RECORD_EMPLOYEE_STATUS_CHANGE_PERMISSION),
      { profileId: employeeProfileId, status: 'ended', effectiveDate: this.enrollmentTerms.opensOn },
    );
    if (!change.ok) throw new Error('Expected a recorded worker status change');
    this.benefitEligibilityStatusChangeId = change.value.id;
  }

  readonly confirmedCobraFacts = {
    federalCobraApplies: true,
    coveredBeforeEvent: true,
    losesCoverageBecauseOfEvent: true,
    grossMisconduct: false,
  };

  get confirmedCobraSchedule() {
    const dateAfterTermination = (days: number) => {
      const date = new Date(this.enrollmentTerms.opensOn);
      date.setUTCDate(date.getUTCDate() + days);
      return date.toISOString().slice(0, 10);
    };
    return {
      employerNoticeDueOn: dateAfterTermination(30), electionNoticeDueOn: dateAfterTermination(44),
      electionDueOn: dateAfterTermination(105), coverageLossOn: this.enrollmentTerms.opensOn,
      potentialCoverageThrough: dateAfterTermination(548),
    };
  }

  healthContinuationReview?: Awaited<ReturnType<WorkforceScenario['reviewHealthContinuation']>>;

  async reviewHealthContinuation(
    evidence: Omit<ReviewHealthContinuationInput, 'enrollmentId' | 'statusChangeId'>,
    actor: 'administrator' | 'unauthorized' | 'other_organization' = 'administrator',
  ) {
    const { wyatt, employeeEnrollmentId, benefitEligibilityStatusChangeId } = this;
    if (!wyatt || !employeeEnrollmentId || !benefitEligibilityStatusChangeId) throw new Error('Expected a recorded employment end');
    const context = this.benefitDeductionActor(actor === 'unauthorized' ? undefined : 'workforce.health_continuation.review');
    return wyatt.modules.workforce.reviewHealthContinuation({
      ...context,
      organizationId: actor === 'other_organization' ? randomUUID() as ExecutionContext['organizationId'] : context.organizationId,
    }, { ...evidence, enrollmentId: employeeEnrollmentId, statusChangeId: benefitEligibilityStatusChangeId });
  }

  async recordBenefitEligibilityReview(authorized = true, statusChangeId = this.benefitEligibilityStatusChangeId) {
    const { wyatt, employeeEnrollmentId } = this;
    if (!wyatt || !employeeEnrollmentId || !statusChangeId) throw new Error('Expected a benefit eligibility review');
    return wyatt.modules.workforce.recordBenefitEligibilityReview(
      this.benefitDeductionActor(authorized ? 'workforce.benefit_eligibility.review' : undefined),
      {
        enrollmentId: employeeEnrollmentId, statusChangeId, outcome: 'ineligible',
        effectiveOn: this.enrollmentTerms.opensOn, rationale: this.benefitEligibilityRationale,
      },
    );
  }

  async readBenefitEligibilityReview(authorized = true) {
    const { wyatt, employeeEnrollmentId, benefitEligibilityStatusChangeId } = this;
    if (!wyatt || !employeeEnrollmentId || !benefitEligibilityStatusChangeId) throw new Error('Expected a benefit eligibility review');
    return wyatt.modules.workforce.getBenefitEligibilityReview(
      this.benefitDeductionActor(authorized ? 'workforce.benefit_eligibility.read' : undefined),
      { enrollmentId: employeeEnrollmentId, statusChangeId: benefitEligibilityStatusChangeId },
    );
  }

  readonly enrollmentNoticeWorkflow = {
    contactPath: 'Benefits desk in the employee portal',
    instructions: 'Submit your election through the employee portal and contact the Benefits desk for assistance.',
  };

  async issueOwnEnrollmentDeadlineNotice(authorized = true) {
    const { wyatt, employeeEnrollmentId, enrollmentNoticeWorkflow } = this;
    if (!wyatt || !employeeEnrollmentId) throw new Error('Expected a published enrollment');
    return wyatt.modules.workforce.issueEmployeeEnrollmentDeadlineNotice(
      this.benefitDeductionActor(authorized ? 'workforce.employee_enrollment.notice.issue' : undefined),
      {
        enrollmentId: employeeEnrollmentId, contactPath: enrollmentNoticeWorkflow.contactPath,
        employerInstructions: enrollmentNoticeWorkflow.instructions,
      },
    );
  }

  async readOwnEnrollmentDeadlineNotice(owner = true) {
    const { wyatt, context, employeeRecordOwnerContext, employeeEnrollmentId } = this;
    if (!wyatt || !context || !employeeRecordOwnerContext || !employeeEnrollmentId) throw new Error('Expected a published enrollment');
    return wyatt.modules.workforce.getOwnEmployeeEnrollmentDeadlineNotice(
      owner ? context : employeeRecordOwnerContext, { enrollmentId: employeeEnrollmentId },
    );
  }

  async submitBenefitElectionDispute(explanation: string, owner = true) {
    const { wyatt, context, employeeRecordOwnerContext, employeeElectionId } = this;
    if (!wyatt || !context || !employeeRecordOwnerContext || !employeeElectionId) throw new Error('Expected a benefit election');
    return wyatt.modules.workforce.submitBenefitElectionDispute(owner ? context : employeeRecordOwnerContext, { electionId: employeeElectionId, explanation });
  }

  async readBenefitElectionDispute(viewer: 'reviewer' | 'employee' | 'unrelated' = 'reviewer') {
    const { wyatt, context, employeeElectionId } = this;
    if (!wyatt || !context || !employeeElectionId) throw new Error('Expected a benefit election');
    const reader = viewer === 'employee' ? context
      : this.benefitDeductionActor(viewer === 'reviewer' ? 'workforce.employee_enrollment.dispute.review' : undefined);
    return wyatt.modules.workforce.getBenefitElectionDispute(reader, { electionId: employeeElectionId });
  }

  async decideBenefitElectionDispute(
    decision: { outcome: 'corrected'; correctedOptionCode: string } | { outcome: 'upheld'; nextReviewPath: string },
    reason: string,
    authorized = true,
  ) {
    const { wyatt, employeeElectionId } = this;
    if (!wyatt || !employeeElectionId) throw new Error('Expected a benefit election');
    return wyatt.modules.workforce.decideBenefitElectionDispute(
      this.benefitDeductionActor(authorized ? 'workforce.employee_enrollment.dispute.review' : undefined),
      { ...decision, electionId: employeeElectionId, reason },
    );
  }

  employeeInformationRequestId?: string;

  async submitOwnEmployeeInformationRequest(requestedInformation: string, asUnlinkedUser = false) {
    const { wyatt, context, employeeRecordOwnerContext } = this;
    if (!wyatt || !context || !employeeRecordOwnerContext) throw new Error('Expected a linked employee');
    return wyatt.modules.workforce.submitEmployeeInformationRequest(
      asUnlinkedUser ? employeeRecordOwnerContext : context,
      { requestedInformation },
    );
  }

  async readOwnEmployeeInformationRequest(asUnlinkedUser = false) {
    const { wyatt, context, employeeRecordOwnerContext, employeeInformationRequestId } = this;
    if (!wyatt || !context || !employeeRecordOwnerContext || !employeeInformationRequestId) {
      throw new Error('Expected a submitted employee information request');
    }
    return wyatt.modules.workforce.getOwnEmployeeInformationRequest(
      asUnlinkedUser ? employeeRecordOwnerContext : context,
      { requestId: employeeInformationRequestId },
    );
  }

  async reviewEmployeeInformationQueue(authorized = true, sameOrganization = true) {
    const { wyatt, employeeRecordOwnerContext } = this;
    if (!wyatt || !employeeRecordOwnerContext) throw new Error('Expected an employee record owner');
    return wyatt.modules.workforce.listEmployeeInformationRequestsForReview({
      ...employeeRecordOwnerContext,
      organizationId: sameOrganization ? employeeRecordOwnerContext.organizationId : randomUUID() as ExecutionContext['organizationId'],
      principal: {
        ...employeeRecordOwnerContext.principal,
        permissions: authorized ? ['workforce.employee_information_request.review'] : [],
      },
    }, {});
  }

  async decideEmployeeInformationRequest(outcome: 'unavailable' | 'provided_separately', asRequester = false) {
    const { wyatt, context, employeeRecordOwnerContext, employeeInformationRequestId } = this;
    if (!wyatt || !context || !employeeRecordOwnerContext || !employeeInformationRequestId) {
      throw new Error('Expected a submitted employee information request');
    }
    const actor = asRequester ? context : employeeRecordOwnerContext;
    return wyatt.modules.workforce.decideEmployeeInformationRequest({
      ...actor,
      principal: { ...actor.principal, permissions: ['workforce.employee_information_request.review'] },
    }, { requestId: employeeInformationRequestId, outcome });
  }

  async prepareOwnProfileCorrectionRequest(): Promise<void> {
    await this.prepareOwnEmployeeProfile();
  }

  async submitOwnProfileCorrectionRequest(): Promise<void> {
    if (!this.wyatt || !this.context) {
      throw new Error('Given step must link the employee account before submitting a correction request');
    }
    this.ownProfileCorrectionRequestCommandResult = await this.wyatt.modules.workforce.submitEmployeeProfileCorrectionRequest(
      this.context,
      this.employeeCorrectionRequestDetails,
    );
  }

  async pendingOwnProfileCorrectionRequestsForRecordOwner(): Promise<Result<unknown>> {
    if (!this.wyatt || !this.employeeRecordOwnerContext || !this.employeeProfileValue) {
      throw new Error('Given step must create an employee profile and record-owner context first');
    }
    const reviewerContext: ExecutionContext = {
      ...this.employeeRecordOwnerContext,
      principal: {
        ...this.employeeRecordOwnerContext.principal,
        permissions: [
          ...this.employeeRecordOwnerContext.principal.permissions,
          CORRECT_EMPLOYEE_PROFILE_PERMISSION,
        ],
      },
    };
    return this.wyatt.modules.workforce.listPendingEmployeeProfileCorrectionRequests(reviewerContext, {
      profileId: this.employeeProfileValue.id,
    });
  }

  get ownProfileCorrectionRequestResult(): Result<unknown> | undefined {
    return this.ownProfileCorrectionRequestCommandResult;
  }
  async approveOwnProfileCorrectionRequest(reason: string): Promise<void> {
    await this.decideOwnProfileCorrectionRequest('corrected', reason);
  }

  async declineOwnProfileCorrectionRequest(reason: string): Promise<void> {
    await this.decideOwnProfileCorrectionRequest('declined', reason);
  }

  private async decideOwnProfileCorrectionRequest(
    outcome: 'corrected' | 'declined',
    reason: string,
  ): Promise<void> {
    if (!this.wyatt || !this.context || !this.employeeRecordOwnerContext) {
      throw new Error('Given step must submit a correction request before record-owner review');
    }
    const submission = this.ownProfileCorrectionRequestCommandResult;
    if (!submission?.ok) throw new Error('Expected a submitted employee correction request');
    const requestId = (submission.value as { readonly requestId: string }).requestId;
    const reviewerContext: ExecutionContext = {
      ...this.employeeRecordOwnerContext,
      principal: {
        ...this.employeeRecordOwnerContext.principal,
        permissions: [
          ...this.employeeRecordOwnerContext.principal.permissions,
          CORRECT_EMPLOYEE_PROFILE_PERMISSION,
        ],
      },
    };
    this.employeeCorrectionDecisionCommandResult = await this.wyatt.modules.workforce.decideEmployeeProfileCorrectionRequest(
      reviewerContext,
      { requestId, outcome, reason },
    );
    if (!this.employeeCorrectionDecisionCommandResult.ok) {
      throw new Error(`Expected the record owner to decide the employee correction request, received ${this.employeeCorrectionDecisionCommandResult.error.code}`);
    }
    this.employeeCorrectionOutcomeCommandResult = await this.wyatt.modules.workforce.getOwnEmployeeProfileCorrectionRequest(
      this.context,
      { requestId },
    );
  }

  get employeeCorrectionDecisionResult(): Result<unknown> | undefined {
    return this.employeeCorrectionDecisionCommandResult;
  }

  get employeeCorrectionOutcomeResult(): Result<unknown> | undefined {
    return this.employeeCorrectionOutcomeCommandResult;
  }

  async preparePossibleDuplicateProfile(): Promise<void> {
    await this.confirmEmployeeEngagementDetails();
    await this.createEmployeeProfile();
  }

  async attemptDuplicateEmployeeProfileCreation(): Promise<void> {
    if (!this.wyatt || !this.context || !this.employeeProfileValue) {
      throw new Error('Given step must create the existing employee profile first');
    }
    this.duplicateProfileCreationAttempt = await this.wyatt.modules.workforce.createEmployeeProfile(
      this.context,
      this.employeeProfileDetails,
    );
  }

  get duplicateProfileCreationResult(): Result<unknown> | undefined {
    return this.duplicateProfileCreationAttempt;
  }

  get organizationId(): string | undefined {
    return this.context?.organizationId;
  }


  async recordOrganizationUnitWithPosition(): Promise<void> {
    if (!this.wyatt || !this.context) throw new Error('Given step must initialize the workforce scenario first');
    this.commandResult = await this.wyatt.modules.workforce.establishOrganizationStructure(this.context, {
      organizationUnit: { name: this.organizationUnitName, updateOwnerName: this.organizationUnitOwner },
      position: { name: this.positionName, updateOwnerName: this.positionOwner },
    });
  }

  async organizationStructure(): Promise<Result<unknown>> {
    if (!this.wyatt || !this.context) throw new Error('Given step must initialize the workforce scenario first');
    return this.wyatt.modules.workforce.listOrganizationStructure(this.context, {});
  }

  get result(): Result<unknown> | undefined {
    return this.commandResult;
  }

  async prepareApprovedWorkerStatusChange(scheduleDownstreamAssignment = false): Promise<void> {
    await this.confirmEmployeeEngagementDetails();
    await this.createEmployeeProfile();
    const context = this.context;
    if (!context || !this.employeeProfileValue || !this.commandResult?.ok) {
      throw new Error('Given step must create the active employee profile first');
    }
    this.context = {
      ...context,
      principal: {
        ...context.principal,
        permissions: [
          ...context.principal.permissions, RECORD_EMPLOYEE_STATUS_CHANGE_PERMISSION,
          ...(scheduleDownstreamAssignment ? [SCHEDULE_FUTURE_EMPLOYEE_ASSIGNMENT_PERMISSION] : []),
        ],
      },
    };
    if (scheduleDownstreamAssignment) await this.recordFutureAssignmentChange();
  }

  get lateWorkerStatusChange() {
    if (!this.context) throw new Error('Expected a worker profile');
    const day = 24 * 60 * 60 * 1000;
    return {
      effectiveDate: new Date(this.context.now.getTime() - 10 * day).toISOString().slice(0, 10),
      decisionDate: new Date(this.context.now.getTime() - 5 * day).toISOString().slice(0, 10),
      recordedAt: this.context.now,
    };
  }

  async recordApprovedWorkerStatusChange(dates?: { effectiveDate: string; decisionDate: string }, authorized = true): Promise<void> {
    if (!this.wyatt || !this.context || !this.employeeProfileValue) {
      throw new Error('Given step must create the active employee profile first');
    }
    this.workerStatusChangeCommandResult = await this.wyatt.modules.workforce.recordEmployeeProfileStatusChange(
      authorized ? this.context : { ...this.context, principal: { ...this.context.principal, permissions: [] } },
      {
        profileId: this.employeeProfileValue.id,
        status: this.workerStatusChange.status,
        effectiveDate: dates?.effectiveDate ?? this.workerStatusChange.effectiveDate,
        decisionDate: dates?.decisionDate,
      },
    );
    this.commandResult = this.workerStatusChangeCommandResult;
  }

  async workerStatusHistory(): Promise<Result<unknown>> {
    if (!this.wyatt || !this.context || !this.employeeProfileValue) {
      throw new Error('Given step must create the employee profile first');
    }
    const reviewerContext: ExecutionContext = {
      ...this.context,
      principal: {
        ...this.context.principal,
        id: randomUUID() as ExecutionContext['principal']['id'],
        permissions: [READ_EMPLOYEE_STATUS_HISTORY_PERMISSION],
      },
    };
    return this.wyatt.modules.workforce.listEmployeeProfileStatusHistory(reviewerContext, {
      profileId: this.employeeProfileValue.id,
    });
  }

  get workerStatusChangeResult(): Result<unknown> | undefined {
    return this.workerStatusChangeCommandResult;
  }
  async deleteConcernEvidenceForRetentionTest(concernId: string) {
    const { ownerDatabase, context } = this;
    if (!ownerDatabase || !context) throw new Error('Expected an isolated database fixture');
    return withOrganization(ownerDatabase, context, async (_transaction, client) => {
      const deleted = await client.query(
        'DELETE FROM workforce.employee_manager_concern_evidence WHERE organization_id=$1 AND concern_id=$2',
        [context.organizationId, concernId],
      );
      return deleted.rowCount;
    });
  }

  async close(): Promise<void> {
    const ownerDatabase = this.ownerDatabase;
    const database = this.database;
    if (!ownerDatabase && !database) return;
    try {
      const context = this.context;
      if (ownerDatabase && context) {
        await withOrganization(ownerDatabase, context, async (_transaction, client) => {
          await client.query('DELETE FROM platform.inbox WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM platform.outbox WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workflow.approval_policy_requests WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workflow.approval_policies WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workflow.approval_groups WHERE organization_id=$1', [context.organizationId]);
          const statusHistoryTable = await client.query<{ readonly exists: boolean }>(
            "SELECT to_regclass('workforce.employee_profile_status_history') IS NOT NULL AS exists",
          );
          if (statusHistoryTable.rows[0]?.exists) {
            await client.query('DELETE FROM workforce.employee_profile_status_history WHERE organization_id=$1', [context.organizationId]);
          }
          await client.query('DELETE FROM workforce.contractor_classification_reviews WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.contractor_renewal_publications WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.agreement_renewal_reviews WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.contractor_termination_notices WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.agreement_termination_proposals WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.agreement_retention_schedules WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.agreement_documents WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.agreement_terms WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.contractor_amendment_publications WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.contractor_agreement_amendments WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.contractor_agreement_publications WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.contractor_agreement_drafts WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.contractor_profiles WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.employee_profile_corrections WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.employee_assignment_history WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.employee_retention_reviews WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.employee_profile_conflicts WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.future_employee_assignments WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.employee_profile_account_links WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.employee_profile_correction_requests WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.employee_agreement_corrections WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.employee_amendment_publications WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.employee_agreement_amendments WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.employee_agreement_responses WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.employee_agreement_signature_failures WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.employee_agreement_signature_requests WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.employee_agreement_publications WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.employee_agreement_drafts WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.employee_agreement_progress WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.grievance_meetings WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.employee_grievance_appeals WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.employee_grievance_outcomes WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.employee_grievances WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.employee_concern_charge_holds WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.employee_manager_concern_evidence WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.employee_retaliation_reports WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.employee_concern_conflicts WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.employee_concern_assessments WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.urgent_safety_alerts WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.employee_concern_investigation_updates WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.employee_manager_concerns WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.accessible_concern_reports WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.urgent_safety_channels WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.employee_concern_contacts WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.cross_border_work_review_tasks WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.worker_mobility_followups WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.cross_border_work_proposals WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.worker_mobility_arrangements WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.local_work_review_owners WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.employee_profiles WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.positions WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workforce.organization_units WHERE organization_id=$1', [context.organizationId]);
        });
        await ownerDatabase.pool.query('DELETE FROM organization.workspaces WHERE organization_id=$1', [context.organizationId]);
      }
    } finally {
      await Promise.all([ownerDatabase?.close(), database?.close()]);
    }
  }
  readonly correctionApprovers = {
    first: randomUUID() as ExecutionContext['principal']['id'],
    remaining: randomUUID() as ExecutionContext['principal']['id'],
  };
  private correctionRequestId?: string;
  private correctionApprovalRequestIds: Record<string, string> = {};
  private correctionApprovalResult?: Result<unknown>;
  private correctionFinalityAttemptResult?: Result<unknown>;

  async prepareNestedApprovalCorrection(): Promise<void> {
    await this.prepareOwnProfileCorrectionRequest();
    const ownerContext = this.employeeRecordOwnerContext;
    if (!this.wyatt || !ownerContext) throw new Error('Given step must establish the employee profile first');
    const workflow = this.wyatt.modules.workflow as unknown as Record<string, (context: ExecutionContext, input: unknown) => Promise<Result<unknown>>>;
    const policyContext: ExecutionContext = {
      ...ownerContext,
      principal: {
        ...ownerContext.principal,
        permissions: [...ownerContext.principal.permissions, 'organization.approval-policy.manage'],
      },
    };
    const groupResult = await workflow.configureApprovalGroup(policyContext, {
      name: 'People Operations reviewers',
      approverPrincipalIds: [this.correctionApprovers.first, this.correctionApprovers.remaining],
    });
    if (!groupResult.ok || typeof groupResult.value !== 'object' || groupResult.value === null || !('id' in groupResult.value) || typeof groupResult.value.id !== 'string') {
      throw new Error('Expected the People Operations approver group to be configured');
    }
    const groupId = groupResult.value.id;
    const policyResult = await workflow.configureApprovalPolicy(policyContext, {
      action: 'workforce.employee_profile.correction',
      expression: { allOf: [{ groupId, mode: 'oneOf' }] },
    });
    if (!policyResult.ok) throw new Error('Expected the nested approval policy to be configured');
  }

  async submitNestedApprovalCorrection(): Promise<void> {
    await this.submitOwnProfileCorrectionRequest();
    const submission = this.ownProfileCorrectionRequestCommandResult;
    if (!submission?.ok || typeof submission.value !== 'object' || submission.value === null || !('requestId' in submission.value) || typeof submission.value.requestId !== 'string') {
      throw new Error('Expected the employee correction request to be submitted');
    }
    this.correctionRequestId = submission.value.requestId;
    const ownerContext = this.employeeRecordOwnerContext;
    if (!this.wyatt || !ownerContext) throw new Error('Given step must establish the employee profile first');
    const approverContext: ExecutionContext = {
      ...ownerContext,
      principal: {
        id: this.correctionApprovers.first,
        kind: 'user',
        permissions: ['workflow.approval.decide'],
      },
    };
    const workflow = this.wyatt.modules.workflow as unknown as Record<string, (context: ExecutionContext, input: unknown) => Promise<Result<unknown>>>;
    const approvalRequests = await workflow.listApprovalRequestsForSubject(approverContext, {
      action: 'workforce.employee_profile.correction',
      subjectId: this.correctionRequestId,
    });
    if (!approvalRequests.ok || !Array.isArray(approvalRequests.value)) {
      throw new Error('Expected workflow approval requests for the submitted correction');
    }
    for (const request of approvalRequests.value) {
      if (typeof request !== 'object' || request === null || !('id' in request) || typeof request.id !== 'string' || !('approverPrincipalId' in request) || typeof request.approverPrincipalId !== 'string') {
        throw new Error('Expected workflow approval requests to identify their approvers');
      }
      this.correctionApprovalRequestIds[request.approverPrincipalId] = request.id;
    }
  }

  async decideCorrectionAsApprover(principalId: string, decision: 'approved' | 'rejected', reason: string): Promise<void> {
    if (!this.wyatt || !this.employeeRecordOwnerContext || !this.correctionRequestId) {
      throw new Error('Given step must submit the correction request before an approver decides');
    }
    const approverContext: ExecutionContext = {
      ...this.employeeRecordOwnerContext,
      principal: {
        id: principalId as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: ['workflow.approval.decide'],
      },
    };
    const approvalRequestId = this.correctionApprovalRequestIds[principalId];
    if (!approvalRequestId) throw new Error('Expected a workflow approval request for this approver');
    this.correctionApprovalResult = await this.wyatt.modules.workflow.decideApprovalRequest(approverContext, {
      requestId: approvalRequestId,
      decision,
      reason,
    });
    await this.processWorkflowDecisionEvent();
  }
  private async processWorkflowDecisionEvent(): Promise<void> {
    const ownerDatabase = this.ownerDatabase;
    const database = this.database;
    const context = this.employeeRecordOwnerContext;
    const subjectId = this.correctionRequestId;
    if (!ownerDatabase || !database || !context || !subjectId) {
      throw new Error('Given step must initialize and submit the employee correction first');
    }
    const event = await withOrganization(ownerDatabase, context, async (_transaction, client) => {
      const result = await client.query<{
        readonly id: string;
        readonly eventId: string;
        readonly name: string;
        readonly payload: unknown;
        readonly attempts: number;
      }>(
        `SELECT id, event_id AS "eventId", event_type AS name, payload, attempts
         FROM platform.outbox
         WHERE organization_id=$1 AND aggregate_id=$2 AND event_type='workflow.RequestDecided' AND completed_at IS NULL
         ORDER BY occurred_at, id LIMIT 1`,
        [context.organizationId, subjectId],
      );
      return result.rows[0];
    });
    if (!event) return;
    const work: ClaimedWork = {
      kind: 'outbox',
      organizationId: context.organizationId,
      ...event,
    };
    const handler = handlers[work.name];
    if (!handler) throw new Error(`No worker handler is registered for ${work.name}`);
    const workerContext: ExecutionContext = {
      organizationId: context.organizationId,
      principal: {
        id: 'worker' as ExecutionContext['principal']['id'],
        kind: 'client',
        permissions: [],
      },
      now: new Date(),
    };
    await processClaimedWork(database, work, (transaction, client) =>
      handler(work, workerContext, transaction, client),
    );
  }

  async tryRemainingApproverDecision(): Promise<void> {
    if (!this.wyatt || !this.employeeRecordOwnerContext || !this.correctionRequestId) {
      throw new Error('Given step must submit the correction request before an approver decides');
    }
    const approverContext: ExecutionContext = {
      ...this.employeeRecordOwnerContext,
      principal: {
        id: this.correctionApprovers.remaining,
        kind: 'user',
        permissions: ['workflow.approval.decide'],
      },
    };
    const approvalRequestId = this.correctionApprovalRequestIds[this.correctionApprovers.remaining];
    if (!approvalRequestId) throw new Error('Expected a workflow approval request for the remaining approver');
    this.correctionFinalityAttemptResult = await this.wyatt.modules.workflow.decideApprovalRequest(approverContext, {
      requestId: approvalRequestId,
      decision: 'approved',
      reason: 'A late decision must not change the completed correction.',
    });
  }

  async employeeCorrectionApprovalStatus(): Promise<Result<unknown>> {
    if (!this.wyatt || !this.context || !this.correctionRequestId) {
      throw new Error('Given step must submit the correction request before checking its status');
    }
    return this.wyatt.modules.workforce.getOwnEmployeeProfileCorrectionRequest(this.context, {
      requestId: this.correctionRequestId,
    });
  }

  get correctionApprovalDecisionResult(): Result<unknown> | undefined {
    return this.correctionApprovalResult;
  }

  get correctionFinalityAttempt(): Result<unknown> | undefined {
    return this.correctionFinalityAttemptResult;
  }

}
