import type { OrganizationId, PrincipalId } from '@wyatt/kernel';

export interface WorkspaceRecord {
  readonly id: OrganizationId;
  readonly name: string;
  readonly primaryOperatingJurisdiction: string;
  readonly createdByPrincipalId: PrincipalId;
}

export interface WorkspaceRepository {
  create(record: WorkspaceRecord): Promise<WorkspaceRecord>;
  find(organizationId: OrganizationId): Promise<WorkspaceRecord | undefined>;
}

export interface ContractorInvitationExpiryRepository extends Pick<WorkspaceRepository, 'find'> {
  setContractorInvitationExpiryDays(organizationId: OrganizationId, expiryDays: number): Promise<number | undefined>;
}

export interface ContractorInvitationExpiryReader extends Pick<WorkspaceRepository, 'find'> {
  getContractorInvitationExpiryDays(organizationId: OrganizationId): Promise<number | undefined>;
}
