import type { OrganizationId, PrincipalId } from '@wyatt/kernel';

export interface SubmitExpenseClaimInput {
  readonly amount: number;
  readonly transactionDate: string;
  readonly currency: string;
  readonly purpose: string;
  readonly receiptReference?: string;
  readonly missingReceiptExplanation?: string;
}

export interface ExpenseClaim extends SubmitExpenseClaimInput {
  readonly id: string;
  readonly organizationId: OrganizationId;
  readonly employeePrincipalId: PrincipalId;
  readonly possibleDuplicate: boolean;
  readonly reviewStatus: 'pending_review';
  readonly submittedAt: Date;
}

export interface GetOwnExpenseClaimInput {
  readonly claimId: string;
}

export interface OwnExpenseClaimDetails {
  readonly id: string;
  readonly amount: number;
  readonly currency: string;
  readonly transactionDate: string;
  readonly conversionBasis: null;
}
