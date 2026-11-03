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
  readonly reviewStatus: 'pending_review' | 'returned';
  readonly submittedAt: Date;
}

export interface GetOwnExpenseClaimInput {
  readonly claimId: string;
}

export interface ReturnExpenseClaimInput {
  readonly claimId: string;
  readonly reason: string;
}
export interface CorrectReturnedExpenseClaimInput {
  readonly claimId: string;
  readonly purpose: string;
  readonly receiptReference?: string;
  readonly missingReceiptExplanation?: string;
}

export interface ExpenseClaimHistoryEntry {
  readonly eventType: 'submitted' | 'returned' | 'corrected';
  readonly amount: number;
  readonly transactionDate: string;
  readonly currency: string;
  readonly purpose: string;
  readonly receiptReference?: string;
  readonly missingReceiptExplanation?: string;
  readonly possibleDuplicate: boolean;
  readonly reviewStatus: 'pending_review' | 'returned';
  readonly reason?: string;
  readonly recordedAt: Date;
}

export interface OwnExpenseClaimDetails {
  readonly id: string;
  readonly amount: number;
  readonly currency: string;
  readonly transactionDate: string;
  readonly conversionBasis: null;
  readonly purpose: string;
  readonly receiptReference?: string;
  readonly missingReceiptExplanation?: string;
  readonly possibleDuplicate: boolean;
  readonly reviewStatus: 'pending_review' | 'returned';
  readonly decisionHistory: readonly ExpenseClaimHistoryEntry[];
}
