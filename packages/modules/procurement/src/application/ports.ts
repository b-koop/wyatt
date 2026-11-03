import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { BusinessNeedRequest, SubmitBusinessNeedRequestInput } from '../contracts.js';

export interface BusinessNeedRequestRepository {
  create(
    organizationId: OrganizationId,
    requesterPrincipalId: PrincipalId,
    input: SubmitBusinessNeedRequestInput,
    createdAt: Date,
  ): Promise<BusinessNeedRequest>;
}
