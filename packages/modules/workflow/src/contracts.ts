import type { ExecutionContext, OrganizationId, PrincipalId } from '@wyatt/kernel';

export const MANAGE_APPROVAL_POLICY_PERMISSION = 'organization.approval-policy.manage';

export interface ConfigureApprovalRequirementInput {
  readonly action: string;
  readonly name: string;
  readonly approverPrincipalId: string;
}

export interface ApprovalRequirement {
  readonly id: string;
  readonly organizationId: OrganizationId;
  readonly action: string;
  readonly name: string;
  readonly approverPrincipalId: PrincipalId;
  readonly configuredByPrincipalId: PrincipalId;
  readonly configuredAt: Date;
}

export interface ApprovalRequirementReader {
  listRequired(organizationId: OrganizationId, action: string): Promise<readonly ApprovalRequirement[]>;
}

export interface ApprovalGateInput {
  readonly action: string;
  readonly subjectId: string;
}

export interface ApprovalGateResult {
  readonly required: readonly ApprovalRequirement[];
  readonly missing: readonly ApprovalRequirement[];
}

export type ApprovalGate = (input: ApprovalGateInput) => Promise<ApprovalGateResult>;
export type RequestApprovalInput = ApprovalGateInput;

export interface DecideApprovalRequestInput {
  readonly requestId: string;
  readonly decision: 'approved' | 'rejected';
}

export interface ApprovalRequest {
  readonly id: string;
  readonly organizationId: OrganizationId;
  readonly action: string;
  readonly subjectId: string;
  readonly requirementId: string;
  readonly approverPrincipalId: PrincipalId;
  readonly requestedByPrincipalId: PrincipalId;
  readonly requestedAt: Date;
  readonly decision: 'approved' | 'rejected' | null;
  readonly decidedAt: Date | null;
}

export interface ApprovalRequestReader {
  listForSubject(organizationId: OrganizationId, input: ApprovalGateInput): Promise<readonly ApprovalRequest[]>;
}
export type ApprovalGateAdapter = (context: ExecutionContext, input: ApprovalGateInput) => Promise<ApprovalGateResult>;
