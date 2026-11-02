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
