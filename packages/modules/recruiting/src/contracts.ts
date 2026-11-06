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
