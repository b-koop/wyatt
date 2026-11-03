import type { OrganizationId, PrincipalId } from '@wyatt/kernel';

export interface SubmitBusinessNeedRequestInput {
  readonly item: string;
  readonly quantity: number;
  readonly workSite: string;
  readonly requestedDeliveryDate: string;
  readonly purpose: string;
}

export interface BusinessNeedRequest extends SubmitBusinessNeedRequestInput {
  readonly id: string;
  readonly organizationId: OrganizationId;
  readonly requesterPrincipalId: PrincipalId;
  readonly status: 'pending_review';
  readonly createdAt: Date;
}
