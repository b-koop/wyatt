import type { ExecutionContext, OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { ContractorInvitationIssuedEvent, ContractorInvitationRedeemedEvent } from '../contracts.js';

export interface ContractingBusinessIdentityRecord {
  readonly organizationId: OrganizationId;
  readonly legalName: string;
  readonly businessAddress: string;
  readonly confirmedByPrincipalId: PrincipalId;
  readonly confirmedAt: Date;
}

export interface ContractingBusinessIdentityRepository {
  save(record: ContractingBusinessIdentityRecord): Promise<ContractingBusinessIdentityRecord>;
}

export interface WorkspaceAdministratorReader {
  isInitialAdministrator(context: ExecutionContext, transaction: unknown): Promise<boolean>;
}
export interface ContractorInvitationRecord {
  readonly id: string;
  readonly organizationId: OrganizationId;
  readonly contractorName: string;
  readonly destinationEmail: string;
  readonly tokenHash: Uint8Array;
  readonly expiresAt: Date;
  readonly status: 'pending';
  readonly issuedByPrincipalId: PrincipalId;
  readonly issuedAt: Date;
}

export interface ContractorInvitationRepository {
  findContractingBusinessIdentity(organizationId: OrganizationId): Promise<ContractingBusinessIdentityRecord | undefined>;
  saveInvitation(record: ContractorInvitationRecord): Promise<ContractorInvitationRecord | undefined>;
  findPendingInvitation(organizationId: OrganizationId, invitationId: string): Promise<ContractorInvitationRecord | undefined>;
  rotatePendingInvitationToken(organizationId: OrganizationId, invitationId: string, tokenHash: Uint8Array): Promise<ContractorInvitationRecord | undefined>;
}

export interface ContractorInvitationExpiryReader {
  getConfiguredExpiryDays(context: ExecutionContext, transaction: unknown): Promise<number | undefined>;
}

export interface ContractorInvitationEventPublisher {
  publish(event: ContractorInvitationIssuedEvent): Promise<void>;
}

export interface ContractorInvitationRedemptionRepository {
  findPendingInvitationByToken(organizationId: OrganizationId, tokenHash: Uint8Array): Promise<ContractorInvitationRecord | undefined>;
  redeemInvitation(organizationId: OrganizationId, invitationId: string, principalId: PrincipalId, redeemedAt: Date): Promise<boolean>;
}

export interface ContractorInvitationRedemptionEventPublisher {
  publish(event: ContractorInvitationRedeemedEvent): Promise<void>;
}
