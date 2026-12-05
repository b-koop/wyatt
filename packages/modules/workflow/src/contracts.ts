import type { ExecutionContext, OrganizationId, PrincipalId } from '@wyatt/kernel';
export interface ConfigureApprovalGroupInput {
  readonly name: string;
  readonly approverPrincipalIds: readonly string[];
}

export interface ApprovalGroup {
  readonly id: string;
  readonly organizationId: OrganizationId;
  readonly name: string;
  readonly approverPrincipalIds: readonly PrincipalId[];
  readonly configuredByPrincipalId: PrincipalId;
  readonly configuredAt: Date;
}

export type ApprovalRule =
  | { readonly allOf: readonly ApprovalRule[] }
  | { readonly oneOf: readonly ApprovalRule[] }
  | { readonly groupId: string; readonly mode: 'allOf' | 'oneOf' };

export interface ConfigureApprovalPolicyInput {
  readonly action: string;
  readonly expression: ApprovalRule;
}

export interface ApprovalPolicy {
  readonly organizationId: OrganizationId;
  readonly action: string;
  readonly expression: ApprovalRule;
  readonly configuredByPrincipalId: PrincipalId;
  readonly configuredAt: Date;
}

export interface ApprovalRequestSummary {
  readonly id: string;
  readonly action: string;
  readonly subjectId: string;
  readonly approverPrincipalId?: PrincipalId;
  readonly decision: 'approved' | 'rejected' | null;
  readonly requestDecision: 'approved' | 'rejected' | null;
  readonly reasons: readonly string[];
  readonly actionable: boolean;
  readonly requestedAt: Date;
  readonly decidedAt: Date | null;
}

export interface RequestDecidedEvent {
  readonly id: string;
  readonly type: 'workflow.RequestDecided';
  readonly aggregateId: string;
  readonly occurredAt: Date;
  readonly payload: {
    readonly action: string;
    readonly subjectId: string;
    readonly decision: 'approved' | 'rejected';
    readonly reasons: readonly string[];
  };
}

export const MANAGE_APPROVAL_POLICY_PERMISSION = 'organization.approval-policy.manage';

export const CONTRACTOR_AGREEMENT_SEND_APPROVAL_ACTION = 'contracts.contractor_agreement.send';

export type ContractorAgreementApprovalPolicy =
  | { readonly source: 'organization_policy'; readonly reviewRequired: true }
  | { readonly source: 'no_configured_policy'; readonly reviewRequired: false };

export interface ApprovalGateInput {
  readonly action: string;
  readonly subjectId: string;
  readonly asOf?: Date;
}

export interface ApprovalGateResult {
  readonly configured: boolean;
  readonly status: 'not_required' | 'pending' | 'approved' | 'rejected';
  readonly reasons: readonly string[];
}

export interface RequestApprovalInput {
  readonly action: string;
  readonly subjectId: string;
}

export interface DecideApprovalRequestInput {
  readonly requestId: string;
  readonly decision: 'approved' | 'rejected';
  readonly reason: string;
}

export type ApprovalGate = (input: ApprovalGateInput) => Promise<ApprovalGateResult>;

export interface ConfigureBusinessRequestRouteInput {
  readonly businessArea: string;
  readonly nextStepOwner: string;
}

export interface SubmitBusinessRequestInput {
  readonly requestReference: string;
  readonly businessArea: string;
  readonly description: string;
  readonly supportingInformation: string;
}

export interface BusinessRequestReceipt extends SubmitBusinessRequestInput {
  readonly id: string;
  readonly nextStepOwner: string;
  readonly status: 'received' | 'awaiting_decision' | 'completed';
  readonly policyResolution?: RoutinePolicyQuestionResolution;
  readonly decision?: 'approved' | 'rejected';
  readonly moreInformationNeeded?: boolean;
  readonly informationQuestion?: string;
  readonly restrictedInformation?: string;
  readonly accessHelp?: {
    readonly code: 'supporting_information_restricted';
    readonly message: string;
    readonly contact: string;
  };
  readonly receivedAt: Date;
}

export type ResolveRoutinePolicyQuestionInput = { readonly requestId: string } & (
  | { readonly kind: 'answer'; readonly answer: string }
  | { readonly kind: 'handoff'; readonly businessArea: string }
);

export type RoutinePolicyQuestionResolution = { readonly completedAt: Date } & (
  | { readonly kind: 'answer'; readonly answer: string }
  | { readonly kind: 'handoff'; readonly businessArea: string; readonly contact: string }
);

export const ROUTINE_POLICY_QUESTION_AREA = 'Routine Workplace Policy';

export type RoutinePolicyQuestionTriage = Pick<BusinessRequestReceipt,
  'id' | 'requestReference' | 'description' | 'nextStepOwner' | 'receivedAt'
>;

export const BUSINESS_REQUEST_APPROVAL_ACTION = 'workflow.business_request.review';

export interface RequestBusinessInformationInput {
  readonly requestId: string;
  readonly question: string;
}

export interface SupplyBusinessInformationInput {
  readonly requestId: string;
  readonly response: string;
}

export interface RecordRestrictedBusinessRequestInformationInput {
  readonly requestId: string;
  readonly information: string;
}

export interface ManageRestrictedBusinessReviewInput {
  readonly requestId: string;
  readonly approverPrincipalId: string;
  readonly action: 'grant' | 'revoke';
}

export type RestrictedBusinessReview =
  | { readonly access: 'available'; readonly information: string }
  | { readonly access: 'unavailable'; readonly message: string; readonly contact: string };

export interface AuthorizeRecordTransferInput {
  readonly requestId: string;
  readonly validUntil: string;
  readonly reviewBy?: string;
  readonly businessDeadline?: string;
}

export interface SendApprovedRecordInput {
  readonly requestId: string;
  readonly recipientPrincipalId: string;
}

export interface RecordTransferResult {
  readonly transferId: string;
  readonly status: 'awaiting_acknowledgement' | 'acknowledged' | 'late_rejected';
  readonly decidedAt?: Date;
  readonly acknowledgedAt?: Date;
  readonly sentAt: Date;
}

export interface ReceivedRecordTransfer extends RecordTransferResult {
  readonly record: {
    readonly requestReference: string;
    readonly businessArea: string;
    readonly description: string;
  };
}

export interface OutstandingRecordTransfer {
  readonly transferId: string;
  readonly status: 'unresolved';
  readonly sentAt: Date;
  readonly reviewBy: Date;
  readonly nextAction: 'confirm_receipt_with_recipient';
}

export type RecordTransferField = keyof ReceivedRecordTransfer['record'];

export interface RecordTransferMismatchInput {
  readonly transferId: string;
  readonly field: RecordTransferField;
}

export interface ReportRecordTransferMismatchInput extends RecordTransferMismatchInput {
  readonly reason: 'unsupported_format' | 'different_meaning';
}

export interface ResolveRecordTransferMismatchInput extends RecordTransferMismatchInput {
  readonly correctedValue: string;
}

export type RecordTransferMismatch = ReportRecordTransferMismatchInput & {
  readonly originalValue: string;
} & (
  | { readonly status: 'unresolved' }
  | { readonly status: 'resolved'; readonly correctedValue: string; readonly decidedAt: Date }
);

export interface RecordTransferBlock {
  readonly status: 'blocked';
  readonly reason: 'permission_revoked';
  readonly revokedAt: Date;
  readonly accessReviewerPrincipalId: string;
}

export interface RecordTransferGroupInput {
  readonly records: readonly SendApprovedRecordInput[];
}

export type RecordTransferGroupEntry = Readonly<SendApprovedRecordInput> & {
  readonly status: RecordTransferResult['status'] | 'failed' | 'pending';
  readonly availableForRecovery: boolean;
};

export type RecordTransferException = Readonly<SendApprovedRecordInput> & {
  readonly status: 'failed';
  readonly reportedAt: Date;
  readonly ownerPrincipalId: string;
  readonly nextAction: 'review_transfer_authorization' | 'confirm_recovery_with_recipient' | 'send_approved_recovery';
};

export type RecordTransferPriorOutcome =
  | { readonly outcome: 'received'; readonly status: RecordTransferResult['status']; readonly retryAvailable: false }
  | { readonly outcome: 'unreceived'; readonly retryAvailable: boolean }
  | { readonly outcome: 'unconfirmed'; readonly retryAvailable: false };

export type RecordTransferMonitoringEntry = Readonly<SendApprovedRecordInput> & {
  readonly status: 'overdue' | 'unresolved' | 'completed';
  readonly detail: RecordTransferResult['status'] | 'failed';
  readonly ownerPrincipalId: string;
};
