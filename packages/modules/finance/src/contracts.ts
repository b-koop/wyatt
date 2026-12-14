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
  readonly reviewStatus: ExpenseClaimReviewStatus;
  readonly submittedAt: Date;
}

export interface DecideExpenseClaimWorkflowInput {
  readonly claimId: string;
  readonly outcome: 'approved' | 'rejected';
  readonly reasons: readonly string[];
}

export const FINANCE_EXPENSE_CLAIM_REVIEW_ACTION = 'finance.expense_claim.review';

export type ExpenseClaimEventType = 'submitted' | 'returned' | 'corrected' | 'approved' | 'rejected';
export type ExpenseClaimReviewStatus = 'pending_review' | 'returned' | 'approved' | 'rejected';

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
  readonly eventType: ExpenseClaimEventType;
  readonly amount: number;
  readonly transactionDate: string;
  readonly currency: string;
  readonly purpose: string;
  readonly receiptReference?: string;
  readonly missingReceiptExplanation?: string;
  readonly possibleDuplicate: boolean;
  readonly reviewStatus: ExpenseClaimReviewStatus;
  readonly reason?: string;
  readonly reasons?: readonly string[];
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
  readonly reviewStatus: ExpenseClaimReviewStatus;
  readonly decisionHistory: readonly ExpenseClaimHistoryEntry[];
}

export interface ExpenseClaimDetails extends OwnExpenseClaimDetails {
  readonly employeePrincipalId: PrincipalId;
}


export interface SubmitContractorInvoiceInput {
  readonly invoiceReference: string;
  readonly agreementReference: string;
  readonly workDescription: string;
  readonly amountMinor: number;
  readonly currency: string;
}

export interface ContractorInvoice extends SubmitContractorInvoiceInput {
  readonly id: string;
  readonly status: 'pending_review' | 'returned_for_correction' | 'corrected_pending_review' | 'approved';
  readonly priorDecision?: { readonly reason: string; readonly decidedAt: Date };
  readonly correctedAt?: Date;
  readonly payment?: {
    readonly status: 'rejected';
    readonly nextAction?: string;
    readonly recordedAt: Date;
  };
  readonly receivedAt: Date;
}

export interface ReturnContractorInvoiceInput {
  readonly invoiceId: string;
  readonly reason: string;
}

export interface CorrectContractorInvoiceInput {
  readonly invoiceId: string;
  readonly workDescription: string;
  readonly amountMinor: number;
}

export interface RecordContractorInvoicePaymentRejectionInput {
  readonly invoiceId: string;
  readonly nextAction?: string;
}

export interface RecordReimbursementPaymentRejectionInput {
  readonly claimId: string;
  readonly reason: string;
}

export interface ReimbursementPaymentRejection extends RecordReimbursementPaymentRejectionInput {
  readonly status: 'rejected';
  readonly recordedAt: Date;
}

export interface ApproveSupplierInvoiceInput {
  readonly invoiceReference: string;
  readonly supplierReference: string;
  readonly reviewReference: string;
}

export interface RecordSupplierInvoiceAccountingInput {
  readonly invoiceId: string;
  readonly accountCode: string;
}

export interface SupplierInvoiceAccounting extends ApproveSupplierInvoiceInput {
  readonly invoiceId: string;
  readonly status: 'approved';
  readonly accounting?: { readonly accountCode: string; readonly recordedAt: Date };
}

export interface ReconciliationEntry {
  readonly reference: string;
  readonly date: string;
  readonly amountMinor: number;
  readonly currency: string;
}

export interface PaymentReconciliationSources {
  readonly periodStart: string;
  readonly periodEnd: string;
  readonly payments: readonly ReconciliationEntry[];
  readonly accounting: readonly ReconciliationEntry[];
}

export interface PaymentReconciliationResult {
  readonly periodStart: string;
  readonly periodEnd: string;
  readonly reconciledAt: Date;
  readonly matched: readonly { readonly payment: ReconciliationEntry; readonly accounting: ReconciliationEntry }[];
  readonly unmatchedPayments: readonly ReconciliationEntry[];
  readonly unmatchedAccounting: readonly ReconciliationEntry[];
}

export interface RecordPostedAccountingEntryInput {
  readonly ledgerReference: string;
  readonly amountMinor: number;
  readonly currency: string;
  readonly approvalReference: string;
}

export interface RecordAccountingCorrectionInput {
  readonly entryId: string;
  readonly correctedAmountMinor: number;
  readonly reason: string;
  readonly policyReference: string;
  readonly approvalReference: string;
}

export interface AccountingEntryHistory {
  readonly original: RecordPostedAccountingEntryInput & { readonly recordedAt: Date };
  readonly correction?: Omit<RecordAccountingCorrectionInput, 'entryId'> & { readonly recordedAt: Date };
}

export interface PrepareFinancialReportInput {
  readonly periodStart: string;
  readonly periodEnd: string;
  readonly currency: string;
}

export interface FinancialReportSource {
  readonly kind: 'original_posting' | 'posting_correction';
  readonly ledgerReference: string;
  readonly approvalReference: string;
  readonly recordedAt: Date;
  readonly amountMinor: number;
}

export interface FinancialReport extends PrepareFinancialReportInput {
  readonly currencyBasis: 'recorded_currency';
  readonly sources: readonly FinancialReportSource[];
}

export interface RecordWorkAssetAcquisitionInput {
  readonly assetReference: string;
  readonly description: string;
  readonly amountMinor: number;
  readonly currency: string;
  readonly accountingClassification: string;
  readonly custodianReference: string;
}

export interface WorkAssetAcquisition extends RecordWorkAssetAcquisitionInput {
  readonly id: string;
  readonly recordedAt: Date;
}
