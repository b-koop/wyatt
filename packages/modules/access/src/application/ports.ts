import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { ContractorMembership } from '../contracts.ts';

export interface ContractorMembershipRepository {
  find(organizationId: OrganizationId, principalId: PrincipalId, now: Date): Promise<ContractorMembership | undefined>;
  grantFromInvitation(membership: ContractorMembership): Promise<ContractorMembership | undefined>;
}
