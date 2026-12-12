import type { OrganizationId, PrincipalId } from '@wyatt/kernel';

export interface ContractorMembership {
  readonly organizationId: OrganizationId;
  readonly principalId: PrincipalId;
  readonly invitationId: string;
  readonly grantedAt: Date;
}

export interface RecordContractorMembershipFromInvitationInput {
  readonly invitationId: string;
  readonly principalId: PrincipalId;
}

export const workspaceRolePermissions = {
  employee: ['timekeeping.time_away.read.own', 'timekeeping.time_away.submit.own'],
  'hr-reviewer': ['onboarding.employee.evidence.review'],
  'line-manager': ['timekeeping.time_away.assigned.decide'],
  'equipment-reviewer': ['procurement.request.read_assigned'],
} as const;

export type WorkspaceRoleId = keyof typeof workspaceRolePermissions;

export interface ChangeWorkspaceRoleInput {
  readonly targetPrincipalId: PrincipalId;
  readonly roleId: WorkspaceRoleId;
}

export interface WorkspaceRoleAssignment extends ChangeWorkspaceRoleInput {
  readonly grantedAt: Date;
  readonly grantedBy: PrincipalId;
}
