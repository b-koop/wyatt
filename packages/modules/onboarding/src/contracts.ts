import type { OrganizationId, PrincipalId } from '@wyatt/kernel';

export interface RecordContractingBusinessIdentityInput {
  readonly legalName: string;
  readonly businessAddress: string;
}

export interface ContractingBusinessIdentity {
  readonly legalName: string;
  readonly businessAddress: string;
}

export interface IssueContractorInvitationInput {
  readonly contractorName: string;
  readonly destinationEmail: string;
}

export interface ContractorInvitation {
  readonly id: string;
  readonly contractorName: string;
  readonly destinationEmail: string;
  readonly expiresAt: Date;
  readonly status: 'pending';
}

export interface ContractorInvitationIssuedEvent {
  readonly id: string;
  readonly aggregateId: string;
  readonly type: 'onboarding.contractor-invitation-issued.v1';
  readonly occurredAt: Date;
  readonly payload: {
    readonly invitationId: string;
    readonly token: string;
    readonly contractorName: string;
    readonly destinationEmail: string;
    readonly businessName: string;
    readonly expiresAt: string;
  };
}

export interface ContractorInvitationRedemption {
  readonly invitationId: string;
  readonly organizationId: OrganizationId;
  readonly contractorName: string;
}

export interface ContractorInvitationRedeemedEvent {
  readonly id: string;
  readonly aggregateId: string;
  readonly type: 'onboarding.contractor-invitation-redeemed.v1';
  readonly occurredAt: Date;
  readonly payload: {
    readonly invitationId: string;
    readonly principalId: PrincipalId;
  };
}
