import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type {
  BusinessNeedRequest,
  ProposedSupplier,
  ProposeSupplierInput,
  SubmitBusinessNeedRequestInput,
} from '../contracts.js';

export interface BusinessNeedRequestRepository {
  create(
    organizationId: OrganizationId,
    requesterPrincipalId: PrincipalId,
    input: SubmitBusinessNeedRequestInput,
    createdAt: Date,
  ): Promise<BusinessNeedRequest>;
}

export interface SupplierProposalRepository {
  create(
    organizationId: OrganizationId,
    proposedByPrincipalId: PrincipalId,
    input: ProposeSupplierInput,
    proposedAt: Date,
  ): Promise<ProposedSupplier>;
}
