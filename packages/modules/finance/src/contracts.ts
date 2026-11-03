import type { OrganizationId, PrincipalId } from '@wyatt/kernel';

export interface SubmitExpenseClaimInput {
  readonly amount: number;
  readonly transactionDate: string;
  readonly currency: string;
  readonly purpose: string;
  readonly receiptReference?: string;
}

export interface ExpenseClaim extends SubmitExpenseClaimInput {
  readonly id: string;
  readonly organizationId: OrganizationId;
  readonly employeePrincipalId: PrincipalId;
  readonly reviewStatus: 'pending_review';
  readonly submittedAt: Date;
}
