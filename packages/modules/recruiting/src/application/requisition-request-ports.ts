import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { RequisitionRequest, RequisitionRequestInput } from '../contracts.ts';

export interface RequisitionRequestRepository {
  createRequest(organizationId: OrganizationId, input: RequisitionRequestInput, requestedAt: Date, principalId: PrincipalId): Promise<RequisitionRequest>;
  getRequest(organizationId: OrganizationId, requestId: string): Promise<RequisitionRequest | undefined>;
}
