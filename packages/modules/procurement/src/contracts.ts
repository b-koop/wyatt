import type { OrganizationId, PrincipalId } from '@wyatt/kernel';

export interface SubmitBusinessNeedRequestInput {
  readonly item: string;
  readonly quantity: number;
  readonly workSite: string;
  readonly requestedDeliveryDate: string;
  readonly purpose: string;
  readonly estimatedCost?: { readonly amountMinor: number; readonly currency: string };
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

export interface PurchaseRequestApproval {
  readonly requestId: string;
  readonly status: 'approved';
  readonly approvedByPrincipalId: PrincipalId;
  readonly approvedAt: Date;
}

export interface ProposeSupplierInput {
  readonly businessIdentity: string;
  readonly contactDetails: string;
}

export interface ProposedSupplier extends ProposeSupplierInput {
  readonly id: string;
  readonly organizationId: OrganizationId;
  readonly proposedByPrincipalId: PrincipalId;
  readonly status: 'proposed';
  readonly proposedAt: Date;
}

export interface ReturnPurchaseRequestInput {
  readonly requestId: string;
  readonly clarificationReason: string;
}

export interface ReturnedPurchaseRequest extends ReturnPurchaseRequestInput {
  readonly status: 'returned';
}

export interface ConfigurePurchaseApprovalLimitInput {
  readonly approverPrincipalId: PrincipalId;
  readonly currency: string;
  readonly maximumAmountMinor: number;
}

export interface RejectedPurchaseRequest {
  readonly requestId: string;
  readonly status: 'rejected';
  readonly reason: 'exceeds_delegated_authority';
}
