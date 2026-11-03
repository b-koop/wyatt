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

export type ApprovalGate = (input: ApprovalGateInput) => Promise<readonly ApprovalRequirement[]>;
export type ApprovalGateAdapter = (context: ExecutionContext, input: ApprovalGateInput) => Promise<readonly ApprovalRequirement[]>;
