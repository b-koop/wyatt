import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { ApprovedRequisitionInput, Requisition } from '../contracts.js';

export interface RequisitionRepository {
  create(
    organizationId: OrganizationId,
    input: ApprovedRequisitionInput,
    openedAt: Date,
    openedByPrincipalId: PrincipalId,
  ): Promise<Requisition>;
  get(organizationId: OrganizationId, requisitionId: string): Promise<Requisition | undefined>;
}
