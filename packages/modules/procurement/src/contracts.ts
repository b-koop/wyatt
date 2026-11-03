import type { OrganizationId, PrincipalId } from '@wyatt/kernel';

export interface SubmitBusinessNeedRequestInput {
  readonly item: string;
  readonly quantity: number;
  readonly workSite: string;
  readonly requestedDeliveryDate: string;
  readonly purpose: string;
  readonly priorCommitmentMadeWithoutApproval?: boolean;
}

export interface BusinessNeedRequest {
  readonly id: string;
  readonly organizationId: OrganizationId;
  readonly requesterPrincipalId: PrincipalId;
  readonly item: string;
  readonly quantity: number;
  readonly workSite: string;
  readonly requestedDeliveryDate: string;
  readonly purpose: string;
  readonly status: 'pending_review';
  readonly commitmentStatus: 'none' | 'unauthorized_commitment';
  readonly createdAt: Date;
}
