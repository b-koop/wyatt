export interface ApprovedRequisitionInput {
  readonly roleTitle: string;
  readonly approvedBudgetReference: string;
  readonly location: string;
  readonly hiringManagerId: string;
}

export interface Requisition extends ApprovedRequisitionInput {
  readonly id: string;
  readonly organizationId: string;
  readonly status: 'sourcing';
  readonly openedAt: Date;
}

export interface RequisitionRequestInput {
  readonly roleTitle: string;
  readonly businessNeed: string;
  readonly duties: string;
  readonly location: string;
}

export interface RequisitionRequest extends RequisitionRequestInput {
  readonly id: string;
  readonly organizationId: string;
  readonly hiringManagerId: string;
  readonly requesterPrincipalId: string;
  readonly status: 'awaiting_review';
  readonly requestedAt: Date;
}
