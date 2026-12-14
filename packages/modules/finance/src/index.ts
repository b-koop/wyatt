import { getCustomerBillingDispute, recordIssuedCustomerInvoice, submitCustomerBillingDispute } from './application/customer-billing-dispute.ts';
import { PostgresCustomerBillingDisputeRepository } from './infrastructure/postgres-customer-billing-dispute-repository.ts';
export type { CustomerBillingDisputeInput, CustomerBillingDisputeReceipt, CustomerBillingDisputeReview, IssuedCustomerInvoiceInput } from './application/customer-billing-dispute.ts';
import { getBillingCompletion, handoffBillingCompletion, recordBillingCompletion } from './application/delivery-billing.ts';
import { PostgresDeliveryBillingRepository } from './infrastructure/postgres-delivery-billing-repository.ts';
export type { BillingCompletion, RecordBillingCompletionInput } from './application/delivery-billing.ts';
import { reportOwnUsWageStatementIssue, getOwnUsWageStatementIssue, listPendingUsWageStatementIssues, reviewUsWageStatementIssue } from './application/us-wage-statement-issue.ts';
import { PostgresUsWageStatementIssueRepository } from './infrastructure/postgres-us-wage-statement-issue-repository.ts';
export type { ReportUsWageStatementIssueInput, ReviewUsWageStatementIssueInput, UsWageStatementIssue } from './application/us-wage-statement-issue.ts';
import { prepareUsWageStatementDelivery, setOwnUsWageStatementConsent, furnishUsWageStatement, getOwnUsWageStatementDelivery } from './application/us-wage-statement-delivery.ts';
import { PostgresUsWageStatementDeliveryRepository } from './infrastructure/postgres-us-wage-statement-delivery-repository.ts';
export type { PrepareUsWageStatementDeliveryInput, SetUsWageStatementConsentInput, FurnishUsWageStatementInput, UsWageStatementDelivery } from './application/us-wage-statement-delivery.ts';
import { getOwnEmployeePayStatement, publishEmployeePayStatement } from './application/employee-pay-statement.ts';
import { PostgresEmployeePayStatementRepository } from './infrastructure/postgres-employee-pay-statement-repository.ts';
export type { EmployeePayStatement, PublishEmployeePayStatementInput } from './application/employee-pay-statement.ts';
import { reviewUsContractorReporting } from './application/us-contractor-reporting-review.ts';
export type { ReviewUsContractorReportingInput, UsContractorReportingReview } from './application/us-contractor-reporting-review.ts';
import { confirmUsWageStatementCorrection, approveUsWageStatementCorrection, recordUsWageStatementCorrectionFiling, getUsWageStatementCorrection } from './application/us-wage-statement-correction.ts';
import { PostgresUsWageStatementCorrectionRepository } from './infrastructure/postgres-us-wage-statement-correction-repository.ts';
export type { ConfirmUsWageStatementCorrectionInput, RecordUsWageStatementCorrectionFilingInput, UsWageStatementCorrectionId, UsWageStatementCorrection } from './application/us-wage-statement-correction.ts';
import { reviewUsWageReporting } from './application/us-wage-reporting-review.ts';
export type { ReviewUsWageReportingInput, UsWageReportingReview } from './application/us-wage-reporting-review.ts';
import { getPayrollPaymentStatus, recordPayrollPaymentObservation } from './application/payroll-payment-status.ts';
import { PostgresPayrollPaymentStatusRepository } from './infrastructure/postgres-payroll-payment-status-repository.ts';
export type { PayrollPaymentStatus, RecordPayrollPaymentObservationInput } from './application/payroll-payment-status.ts';
import { decidePayrollResult, getPayrollResultReview, recordPayrollResultReview } from './application/payroll-result-review.ts';
import { PostgresPayrollResultReviewRepository } from './infrastructure/postgres-payroll-result-review-repository.ts';
export type { DecidePayrollResultInput, PayrollResultReview, RecordPayrollResultReviewInput } from './application/payroll-result-review.ts';
import { reviewPayrollInputs } from './application/payroll-input-review.ts';
export type { PayrollInputReview, ReviewPayrollInputsInput } from './application/payroll-input-review.ts';
export type { ContractorInvoiceReview, ContractorCommercialTermsSubject, ContractorCommercialTermsReadiness, RecordContractorCommercialTermsInput } from './application/contractor-invoice.ts';
import { getContractorInvoiceForReview, getContractorCommercialTermsReadiness, recordContractorCommercialTerms, approveContractorInvoice, correctOwnContractorInvoice, getOwnContractorInvoice, recordContractorInvoicePaymentRejection, returnContractorInvoiceForCorrection, submitContractorInvoice } from './application/contractor-invoice.ts';
import { PostgresContractorInvoiceRepository } from './infrastructure/postgres-contractor-invoice-repository.ts';
import type { DatabaseTransaction } from '@wyatt/db';
import { submitExpenseClaim } from './application/submit-expense-claim.ts';
import { returnExpenseClaim } from './application/return-expense-claim.ts';
import { correctReturnedExpenseClaim } from './application/correct-returned-expense-claim.ts';
import { getOwnExpenseClaim } from './application/get-own-expense-claim.ts';
import { getExpenseClaimForReview } from './application/get-expense-claim-for-review.ts';
import { decideExpenseClaimWorkflow } from './application/decide-expense-claim-workflow.ts';
import { PostgresExpenseClaimRepository } from './infrastructure/postgres-expense-claim-repository.ts';

import { getReimbursementPaymentException, recordReimbursementPaymentRejection } from './application/reimbursement-payment.ts';
import { PostgresReimbursementPaymentRepository } from './infrastructure/postgres-reimbursement-payment-repository.ts';

import { getSupplierInvoiceAccounting, recordSupplierInvoiceAccounting, recordSupplierInvoiceApproval } from './application/supplier-invoice-accounting.ts';
import { PostgresSupplierInvoiceAccountingRepository } from './infrastructure/postgres-supplier-invoice-accounting-repository.ts';

import { getPaymentReconciliation, reconcilePaymentRecords, recordPaymentReconciliationSources } from './application/payment-reconciliation.ts';
import { PostgresPaymentReconciliationRepository } from './infrastructure/postgres-payment-reconciliation-repository.ts';

import { getAccountingEntryHistory, recordAccountingCorrection, recordPostedAccountingEntry } from './application/accounting-correction.ts';
import { PostgresAccountingCorrectionRepository } from './infrastructure/postgres-accounting-correction-repository.ts';

import { prepareFinancialReport } from './application/financial-report.ts';
import { PostgresFinancialReportRepository } from './infrastructure/postgres-financial-report-repository.ts';

import { getWorkAssetAcquisition, recordWorkAssetAcquisition } from './application/work-asset.ts';
import { PostgresWorkAssetRepository } from './infrastructure/postgres-work-asset-repository.ts';

export type {
  RecordWorkAssetAcquisitionInput,
  WorkAssetAcquisition,
  FinancialReport,
  PrepareFinancialReportInput,
  AccountingEntryHistory,
  RecordAccountingCorrectionInput,
  RecordPostedAccountingEntryInput,
  PaymentReconciliationResult,
  PaymentReconciliationSources,
  ApproveSupplierInvoiceInput,
  RecordSupplierInvoiceAccountingInput,
  SupplierInvoiceAccounting,
  ContractorInvoice,
  CorrectContractorInvoiceInput,
  ReturnContractorInvoiceInput,
  RecordContractorInvoicePaymentRejectionInput,
  RecordReimbursementPaymentRejectionInput,
  ReimbursementPaymentRejection,
  SubmitContractorInvoiceInput,
  CorrectReturnedExpenseClaimInput,
  DecideExpenseClaimWorkflowInput,
  ExpenseClaim,
  ExpenseClaimDetails,
  ExpenseClaimEventType,
  ExpenseClaimHistoryEntry,
  ExpenseClaimReviewStatus,
  GetOwnExpenseClaimInput,
  OwnExpenseClaimDetails,
  ReturnExpenseClaimInput,
  SubmitExpenseClaimInput,
} from './contracts.js';
export { FINANCE_EXPENSE_CLAIM_REVIEW_ACTION } from './contracts.ts';

interface FinanceUnitOfWork {
  readonly transaction: unknown;
  readonly workflowApprovalRequest?: (input: { readonly action: string; readonly subjectId: string }) => Promise<void>;
}

export function createFinanceModule() {
  return {
    operations: {
      reviewPayrollInputs,
      publishEmployeePayStatement: async (context: Parameters<typeof publishEmployeePayStatement>[0], input: unknown, uow: FinanceUnitOfWork) =>
        publishEmployeePayStatement(context, input, new PostgresEmployeePayStatementRepository(uow.transaction as DatabaseTransaction)),
      getOwnEmployeePayStatement: async (context: Parameters<typeof getOwnEmployeePayStatement>[0], input: unknown, uow: FinanceUnitOfWork) =>
        getOwnEmployeePayStatement(context, input, new PostgresEmployeePayStatementRepository(uow.transaction as DatabaseTransaction)),
      reviewUsWageReporting,
      reportOwnUsWageStatementIssue: async (context: Parameters<typeof reportOwnUsWageStatementIssue>[0], input: unknown, uow: FinanceUnitOfWork) =>
        reportOwnUsWageStatementIssue(context, input, new PostgresUsWageStatementIssueRepository(uow.transaction as DatabaseTransaction)),
      getOwnUsWageStatementIssue: async (context: Parameters<typeof getOwnUsWageStatementIssue>[0], input: unknown, uow: FinanceUnitOfWork) =>
        getOwnUsWageStatementIssue(context, input, new PostgresUsWageStatementIssueRepository(uow.transaction as DatabaseTransaction)),
      listPendingUsWageStatementIssues: async (context: Parameters<typeof listPendingUsWageStatementIssues>[0], _input: unknown, uow: FinanceUnitOfWork) =>
        listPendingUsWageStatementIssues(context, new PostgresUsWageStatementIssueRepository(uow.transaction as DatabaseTransaction)),
      reviewUsWageStatementIssue: async (context: Parameters<typeof reviewUsWageStatementIssue>[0], input: unknown, uow: FinanceUnitOfWork) =>
        reviewUsWageStatementIssue(context, input, new PostgresUsWageStatementIssueRepository(uow.transaction as DatabaseTransaction)),
      recordIssuedCustomerInvoice: async (context: Parameters<typeof recordIssuedCustomerInvoice>[0], input: unknown, uow: FinanceUnitOfWork) =>
        recordIssuedCustomerInvoice(context, input, new PostgresCustomerBillingDisputeRepository(uow.transaction as DatabaseTransaction)),
      submitCustomerBillingDispute: async (context: Parameters<typeof submitCustomerBillingDispute>[0], input: unknown, uow: FinanceUnitOfWork) =>
        submitCustomerBillingDispute(context, input, new PostgresCustomerBillingDisputeRepository(uow.transaction as DatabaseTransaction)),
      getCustomerBillingDispute: async (context: Parameters<typeof getCustomerBillingDispute>[0], input: unknown, uow: FinanceUnitOfWork) =>
        getCustomerBillingDispute(context, input, new PostgresCustomerBillingDisputeRepository(uow.transaction as DatabaseTransaction)),
      recordBillingCompletion: async (context: Parameters<typeof recordBillingCompletion>[0], input: unknown, uow: FinanceUnitOfWork) =>
        recordBillingCompletion(context, input, new PostgresDeliveryBillingRepository(uow.transaction as DatabaseTransaction)),
      handoffBillingCompletion: async (context: Parameters<typeof handoffBillingCompletion>[0], input: unknown, uow: FinanceUnitOfWork) =>
        handoffBillingCompletion(context, input, new PostgresDeliveryBillingRepository(uow.transaction as DatabaseTransaction)),
      getBillingCompletion: async (context: Parameters<typeof getBillingCompletion>[0], input: unknown, uow: FinanceUnitOfWork) =>
        getBillingCompletion(context, input, new PostgresDeliveryBillingRepository(uow.transaction as DatabaseTransaction)),
      prepareUsWageStatementDelivery: async (context: Parameters<typeof prepareUsWageStatementDelivery>[0], input: unknown, uow: FinanceUnitOfWork) =>
        prepareUsWageStatementDelivery(context, input, new PostgresUsWageStatementDeliveryRepository(uow.transaction as DatabaseTransaction)),
      setOwnUsWageStatementConsent: async (context: Parameters<typeof setOwnUsWageStatementConsent>[0], input: unknown, uow: FinanceUnitOfWork) =>
        setOwnUsWageStatementConsent(context, input, new PostgresUsWageStatementDeliveryRepository(uow.transaction as DatabaseTransaction)),
      furnishUsWageStatement: async (context: Parameters<typeof furnishUsWageStatement>[0], input: unknown, uow: FinanceUnitOfWork) =>
        furnishUsWageStatement(context, input, new PostgresUsWageStatementDeliveryRepository(uow.transaction as DatabaseTransaction)),
      getOwnUsWageStatementDelivery: async (context: Parameters<typeof getOwnUsWageStatementDelivery>[0], _input: unknown, uow: FinanceUnitOfWork) =>
        getOwnUsWageStatementDelivery(context, new PostgresUsWageStatementDeliveryRepository(uow.transaction as DatabaseTransaction)),
      reviewUsContractorReporting,
      confirmUsWageStatementCorrection: async (context: Parameters<typeof confirmUsWageStatementCorrection>[0], input: unknown, uow: FinanceUnitOfWork) =>
        confirmUsWageStatementCorrection(context, input, new PostgresUsWageStatementCorrectionRepository(uow.transaction as DatabaseTransaction)),
      approveUsWageStatementCorrection: async (context: Parameters<typeof approveUsWageStatementCorrection>[0], input: unknown, uow: FinanceUnitOfWork) =>
        approveUsWageStatementCorrection(context, input, new PostgresUsWageStatementCorrectionRepository(uow.transaction as DatabaseTransaction)),
      recordUsWageStatementCorrectionFiling: async (context: Parameters<typeof recordUsWageStatementCorrectionFiling>[0], input: unknown, uow: FinanceUnitOfWork) =>
        recordUsWageStatementCorrectionFiling(context, input, new PostgresUsWageStatementCorrectionRepository(uow.transaction as DatabaseTransaction)),
      getUsWageStatementCorrection: async (context: Parameters<typeof getUsWageStatementCorrection>[0], input: unknown, uow: FinanceUnitOfWork) =>
        getUsWageStatementCorrection(context, input, new PostgresUsWageStatementCorrectionRepository(uow.transaction as DatabaseTransaction)),
      recordPayrollPaymentObservation: async (context: Parameters<typeof recordPayrollPaymentObservation>[0], input: unknown, uow: FinanceUnitOfWork) =>
        recordPayrollPaymentObservation(context, input, new PostgresPayrollPaymentStatusRepository(uow.transaction as DatabaseTransaction)),
      getPayrollPaymentStatus: async (context: Parameters<typeof getPayrollPaymentStatus>[0], input: unknown, uow: FinanceUnitOfWork) =>
        getPayrollPaymentStatus(context, input, new PostgresPayrollPaymentStatusRepository(uow.transaction as DatabaseTransaction)),
      recordPayrollResultReview: async (context: Parameters<typeof recordPayrollResultReview>[0], input: unknown, uow: FinanceUnitOfWork) =>
        recordPayrollResultReview(context, input, new PostgresPayrollResultReviewRepository(uow.transaction as DatabaseTransaction)),
      decidePayrollResult: async (context: Parameters<typeof decidePayrollResult>[0], input: unknown, uow: FinanceUnitOfWork) =>
        decidePayrollResult(context, input, new PostgresPayrollResultReviewRepository(uow.transaction as DatabaseTransaction)),
      getPayrollResultReview: async (context: Parameters<typeof getPayrollResultReview>[0], input: unknown, uow: FinanceUnitOfWork) =>
        getPayrollResultReview(context, input, new PostgresPayrollResultReviewRepository(uow.transaction as DatabaseTransaction)),
      recordContractorCommercialTerms: async (context: Parameters<typeof recordContractorCommercialTerms>[0], input: unknown, uow: FinanceUnitOfWork) =>
        recordContractorCommercialTerms(context, input, new PostgresContractorInvoiceRepository(uow.transaction as DatabaseTransaction)),
      getContractorInvoiceForReview: async (context: Parameters<typeof getContractorInvoiceForReview>[0], input: unknown, uow: FinanceUnitOfWork) =>
        getContractorInvoiceForReview(context, input, new PostgresContractorInvoiceRepository(uow.transaction as DatabaseTransaction)),
      getContractorCommercialTermsReadiness: async (context: Parameters<typeof getContractorCommercialTermsReadiness>[0], input: unknown, uow: FinanceUnitOfWork) =>
        getContractorCommercialTermsReadiness(context, input, new PostgresContractorInvoiceRepository(uow.transaction as DatabaseTransaction)),
      submitContractorInvoice: async (context: Parameters<typeof submitContractorInvoice>[0], input: unknown, uow: FinanceUnitOfWork) =>
        submitContractorInvoice(context, input, new PostgresContractorInvoiceRepository(uow.transaction as DatabaseTransaction)),
      returnContractorInvoiceForCorrection: async (context: Parameters<typeof returnContractorInvoiceForCorrection>[0], input: unknown, uow: FinanceUnitOfWork) =>
        returnContractorInvoiceForCorrection(context, input, new PostgresContractorInvoiceRepository(uow.transaction as DatabaseTransaction)),
      correctOwnContractorInvoice: async (context: Parameters<typeof correctOwnContractorInvoice>[0], input: unknown, uow: FinanceUnitOfWork) =>
        correctOwnContractorInvoice(context, input, new PostgresContractorInvoiceRepository(uow.transaction as DatabaseTransaction)),
      approveContractorInvoice: async (context: Parameters<typeof approveContractorInvoice>[0], input: unknown, uow: FinanceUnitOfWork) =>
        approveContractorInvoice(context, input, new PostgresContractorInvoiceRepository(uow.transaction as DatabaseTransaction)),
      recordContractorInvoicePaymentRejection: async (context: Parameters<typeof recordContractorInvoicePaymentRejection>[0], input: unknown, uow: FinanceUnitOfWork) =>
        recordContractorInvoicePaymentRejection(context, input, new PostgresContractorInvoiceRepository(uow.transaction as DatabaseTransaction)),
      getOwnContractorInvoice: async (context: Parameters<typeof getOwnContractorInvoice>[0], input: unknown, uow: FinanceUnitOfWork) =>
        getOwnContractorInvoice(context, input, new PostgresContractorInvoiceRepository(uow.transaction as DatabaseTransaction)),
      recordReimbursementPaymentRejection: async (context: Parameters<typeof recordReimbursementPaymentRejection>[0], input: unknown, uow: FinanceUnitOfWork) =>
        recordReimbursementPaymentRejection(context, input, new PostgresReimbursementPaymentRepository(uow.transaction as DatabaseTransaction)),
      getReimbursementPaymentException: async (context: Parameters<typeof getReimbursementPaymentException>[0], input: unknown, uow: FinanceUnitOfWork) =>
        getReimbursementPaymentException(context, input, new PostgresReimbursementPaymentRepository(uow.transaction as DatabaseTransaction)),
      recordSupplierInvoiceApproval: async (context: Parameters<typeof recordSupplierInvoiceApproval>[0], input: unknown, uow: FinanceUnitOfWork) =>
        recordSupplierInvoiceApproval(context, input, new PostgresSupplierInvoiceAccountingRepository(uow.transaction as DatabaseTransaction)),
      recordSupplierInvoiceAccounting: async (context: Parameters<typeof recordSupplierInvoiceAccounting>[0], input: unknown, uow: FinanceUnitOfWork) =>
        recordSupplierInvoiceAccounting(context, input, new PostgresSupplierInvoiceAccountingRepository(uow.transaction as DatabaseTransaction)),
      getSupplierInvoiceAccounting: async (context: Parameters<typeof getSupplierInvoiceAccounting>[0], input: unknown, uow: FinanceUnitOfWork) =>
        getSupplierInvoiceAccounting(context, input, new PostgresSupplierInvoiceAccountingRepository(uow.transaction as DatabaseTransaction)),
      recordPaymentReconciliationSources: async (context: Parameters<typeof recordPaymentReconciliationSources>[0], input: unknown, uow: FinanceUnitOfWork) =>
        recordPaymentReconciliationSources(context, input, new PostgresPaymentReconciliationRepository(uow.transaction as DatabaseTransaction)),
      reconcilePaymentRecords: async (context: Parameters<typeof reconcilePaymentRecords>[0], input: unknown, uow: FinanceUnitOfWork) =>
        reconcilePaymentRecords(context, input, new PostgresPaymentReconciliationRepository(uow.transaction as DatabaseTransaction)),
      getPaymentReconciliation: async (context: Parameters<typeof getPaymentReconciliation>[0], input: unknown, uow: FinanceUnitOfWork) =>
        getPaymentReconciliation(context, input, new PostgresPaymentReconciliationRepository(uow.transaction as DatabaseTransaction)),
      recordPostedAccountingEntry: async (context: Parameters<typeof recordPostedAccountingEntry>[0], input: unknown, uow: FinanceUnitOfWork) =>
        recordPostedAccountingEntry(context, input, new PostgresAccountingCorrectionRepository(uow.transaction as DatabaseTransaction)),
      recordAccountingCorrection: async (context: Parameters<typeof recordAccountingCorrection>[0], input: unknown, uow: FinanceUnitOfWork) =>
        recordAccountingCorrection(context, input, new PostgresAccountingCorrectionRepository(uow.transaction as DatabaseTransaction)),
      getAccountingEntryHistory: async (context: Parameters<typeof getAccountingEntryHistory>[0], input: unknown, uow: FinanceUnitOfWork) =>
        getAccountingEntryHistory(context, input, new PostgresAccountingCorrectionRepository(uow.transaction as DatabaseTransaction)),
      prepareFinancialReport: async (context: Parameters<typeof prepareFinancialReport>[0], input: unknown, uow: FinanceUnitOfWork) =>
        prepareFinancialReport(context, input, new PostgresFinancialReportRepository(uow.transaction as DatabaseTransaction)),
      recordWorkAssetAcquisition: async (context: Parameters<typeof recordWorkAssetAcquisition>[0], input: unknown, uow: FinanceUnitOfWork) =>
        recordWorkAssetAcquisition(context, input, new PostgresWorkAssetRepository(uow.transaction as DatabaseTransaction)),
      getWorkAssetAcquisition: async (context: Parameters<typeof getWorkAssetAcquisition>[0], input: unknown, uow: FinanceUnitOfWork) =>
        getWorkAssetAcquisition(context, input, new PostgresWorkAssetRepository(uow.transaction as DatabaseTransaction)),
      submitExpenseClaim: async (
        context: Parameters<typeof submitExpenseClaim>[0],
        input: unknown,
        uow: FinanceUnitOfWork,
      ) => submitExpenseClaim(
        context,
        input,
        new PostgresExpenseClaimRepository(uow.transaction as DatabaseTransaction),
        uow.workflowApprovalRequest,
      ),
      getExpenseClaimForReview: async (
        context: Parameters<typeof getExpenseClaimForReview>[0],
        input: unknown,
        uow: FinanceUnitOfWork,
      ) => getExpenseClaimForReview(
        context,
        input,
        new PostgresExpenseClaimRepository(uow.transaction as DatabaseTransaction),
      ),
      decideExpenseClaimWorkflow: async (
        context: Parameters<typeof decideExpenseClaimWorkflow>[0],
        input: unknown,
        uow: FinanceUnitOfWork,
      ) => decideExpenseClaimWorkflow(
        context,
        input,
        new PostgresExpenseClaimRepository(uow.transaction as DatabaseTransaction),
      ),
      getOwnExpenseClaim: async (
        context: Parameters<typeof getOwnExpenseClaim>[0],
        input: unknown,
        uow: FinanceUnitOfWork,
      ) => getOwnExpenseClaim(
        context,
        input,
        new PostgresExpenseClaimRepository(uow.transaction as DatabaseTransaction),
      ),
      returnExpenseClaim: async (
        context: Parameters<typeof returnExpenseClaim>[0],
        input: unknown,
        uow: FinanceUnitOfWork,
      ) => returnExpenseClaim(
        context,
        input,
        new PostgresExpenseClaimRepository(uow.transaction as DatabaseTransaction),
      ),
      correctReturnedExpenseClaim: async (
        context: Parameters<typeof correctReturnedExpenseClaim>[0],
        input: unknown,
        uow: FinanceUnitOfWork,
      ) => correctReturnedExpenseClaim(
        context,
        input,
        new PostgresExpenseClaimRepository(uow.transaction as DatabaseTransaction),
      ),
    },
  } as const;
}
