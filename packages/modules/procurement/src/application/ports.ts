import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type {
  BusinessNeedRequest,
  AssignedBusinessNeedRequest,
  AssignBusinessNeedRequestInput,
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

export interface AssignedBusinessNeedRequestRepository {
  assign(context: import('@wyatt/kernel').ExecutionContext, input: AssignBusinessNeedRequestInput): Promise<AssignedBusinessNeedRequest | undefined>;
  listAssigned(context: import('@wyatt/kernel').ExecutionContext): Promise<AssignedBusinessNeedRequest[]>;
  getAssigned(context: import('@wyatt/kernel').ExecutionContext, requestId: string): Promise<AssignedBusinessNeedRequest | undefined>;
}

export interface SupplierProposalRepository {
  create(
    organizationId: OrganizationId,
    proposedByPrincipalId: PrincipalId,
    input: ProposeSupplierInput,
    proposedAt: Date,
  ): Promise<ProposedSupplier>;
}
