import { configurePurchaseApprovalLimit, getOwnRejectedPurchaseRequest, rejectPurchaseOutsideAuthority } from './application/purchase-approval-authority.ts';
import { getOwnReturnedPurchaseRequest, returnPurchaseRequest } from './application/purchase-request-clarification.ts';
import type { ExecutionContext } from '@wyatt/kernel';
import { approvePurchaseRequest } from './application/approve-purchase-request.ts';
import { proposeSupplier } from './application/propose-supplier.ts';
import { PostgresSupplierProposalRepository } from './infrastructure/postgres-supplier-proposal-repository.ts';
import type { DatabaseTransaction } from '@wyatt/db';
import { submitBusinessNeedRequest } from './application/submit-business-need-request.ts';
import { PostgresBusinessNeedRequestRepository } from './infrastructure/postgres-business-need-request-repository.ts';
import { assignBusinessNeedRequest } from './application/assign-business-need-request.ts';
import { getAssignedBusinessNeedRequest, getAssignedBusinessNeedRequestQueue } from './application/assigned-business-need-request.ts';

import { getSupplierInvoiceReview, reviewSupplierInvoice } from './application/supplier-invoice-review.ts';
import { PostgresSupplierInvoiceReviewRepository } from './infrastructure/postgres-supplier-invoice-review-repository.ts';

import { clearReceivingSafetyHold, getReceivingSafetyHold, placeReceivingSafetyHold, getReceivingOrderStatus, getStockCountDiscrepancy, recordGoodsReceipt, registerReceivingOrder, reportStockCountDiscrepancy } from './application/goods-receipt.ts';
import { PostgresGoodsReceiptRepository } from './infrastructure/postgres-goods-receipt-repository.ts';

import { getSupplierEvaluation, recordSupplierEvaluation } from './application/supplier-evaluation.ts';
import { PostgresSupplierEvaluationRepository } from './infrastructure/postgres-supplier-evaluation-repository.ts';

import { escalateSupplierRiskFinding, getAssignedSupplierRiskFinding } from './application/supplier-risk-finding.ts';
import { PostgresSupplierRiskFindingRepository } from './infrastructure/postgres-supplier-risk-finding-repository.ts';

import { getSupplierDeliveryFailure, recordSupplierDeliveryFailure } from './application/supplier-delivery-failure.ts';
import { PostgresSupplierDeliveryFailureRepository } from './infrastructure/postgres-supplier-delivery-failure-repository.ts';

import { recordSupplierEvidence, reviewSupplierEvidence } from './application/supplier-evidence.ts';
import { PostgresSupplierEvidenceRepository } from './infrastructure/postgres-supplier-evidence-repository.ts';

import { assignOrderToSupplier, confirmSupplierOrder, getSupplierOrder, reportSupplierOrderDelay } from './application/supplier-order.ts';
import { PostgresSupplierOrderRepository } from './infrastructure/postgres-supplier-order-repository.ts';

import { getDeliveredGoodsInvoiceForReview, submitDeliveredGoodsInvoice } from './application/delivered-goods-invoice.ts';
import { PostgresDeliveredGoodsInvoiceRepository } from './infrastructure/postgres-delivered-goods-invoice-repository.ts';

export type {
  DeliveredGoodsInvoice,
  SubmitDeliveredGoodsInvoiceInput,
  ReportSupplierOrderDelayInput,
  AssignOrderToSupplierInput,
  ConfirmSupplierOrderInput,
  SupplierOrder,
  RecordSupplierEvidenceInput,
  SupplierEvidenceReview,
  RecordSupplierDeliveryFailureInput,
  SupplierDeliveryFailure,
  EscalateSupplierRiskFindingInput,
  SupplierRiskFinding,
  RecordSupplierEvaluationInput,
  SupplierEvaluation,
  ClearReceivingSafetyHoldInput,
  PlaceReceivingSafetyHoldInput,
  ReceivingSafetyHold,
  ReceivingSafetyHoldKey,
  ReportStockCountDiscrepancyInput,
  StockCountDiscrepancy,
  GoodsReceipt,
  ReceivingOrderStatus,
  RecordGoodsReceiptInput,
  RegisterReceivingOrderInput,
  ReviewSupplierInvoiceInput,
  SupplierInvoiceReview,
  BusinessNeedRequest,
  PurchaseRequestApproval,
  ConfigurePurchaseApprovalLimitInput,
  RejectedPurchaseRequest,
  ReturnedPurchaseRequest,
  ReturnPurchaseRequestInput,
  ProposedSupplier,
  ProposeSupplierInput,
  SubmitBusinessNeedRequestInput,
  AssignBusinessNeedRequestInput,
  AssignedBusinessNeedRequest,
} from './contracts.js';

export function createProcurementModule() {
  return {
    operations: {
      submitDeliveredGoodsInvoice: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        submitDeliveredGoodsInvoice(context, input, new PostgresDeliveredGoodsInvoiceRepository(uow.transaction as DatabaseTransaction)),
      getDeliveredGoodsInvoiceForReview: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getDeliveredGoodsInvoiceForReview(context, input, new PostgresDeliveredGoodsInvoiceRepository(uow.transaction as DatabaseTransaction)),
      reportSupplierOrderDelay: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        reportSupplierOrderDelay(context, input, new PostgresSupplierOrderRepository(uow.transaction as DatabaseTransaction)),
      assignOrderToSupplier: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        assignOrderToSupplier(context, input, new PostgresSupplierOrderRepository(uow.transaction as DatabaseTransaction)),
      confirmSupplierOrder: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        confirmSupplierOrder(context, input, new PostgresSupplierOrderRepository(uow.transaction as DatabaseTransaction)),
      getSupplierOrder: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getSupplierOrder(context, input, new PostgresSupplierOrderRepository(uow.transaction as DatabaseTransaction)),
      recordSupplierEvidence: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        recordSupplierEvidence(context, input, new PostgresSupplierEvidenceRepository(uow.transaction as DatabaseTransaction)),
      reviewSupplierEvidence: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        reviewSupplierEvidence(context, input, new PostgresSupplierEvidenceRepository(uow.transaction as DatabaseTransaction)),
      recordSupplierDeliveryFailure: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        recordSupplierDeliveryFailure(context, input, new PostgresSupplierDeliveryFailureRepository(uow.transaction as DatabaseTransaction)),
      getSupplierDeliveryFailure: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getSupplierDeliveryFailure(context, input, new PostgresSupplierDeliveryFailureRepository(uow.transaction as DatabaseTransaction)),
      escalateSupplierRiskFinding: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        escalateSupplierRiskFinding(context, input, new PostgresSupplierRiskFindingRepository(uow.transaction as DatabaseTransaction)),
      getAssignedSupplierRiskFinding: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getAssignedSupplierRiskFinding(context, input, new PostgresSupplierRiskFindingRepository(uow.transaction as DatabaseTransaction)),
      recordSupplierEvaluation: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        recordSupplierEvaluation(context, input, new PostgresSupplierEvaluationRepository(uow.transaction as DatabaseTransaction)),
      getSupplierEvaluation: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getSupplierEvaluation(context, input, new PostgresSupplierEvaluationRepository(uow.transaction as DatabaseTransaction)),
      placeReceivingSafetyHold: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        placeReceivingSafetyHold(context, input, new PostgresGoodsReceiptRepository(uow.transaction as DatabaseTransaction)),
      clearReceivingSafetyHold: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        clearReceivingSafetyHold(context, input, new PostgresGoodsReceiptRepository(uow.transaction as DatabaseTransaction)),
      getReceivingSafetyHold: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getReceivingSafetyHold(context, input, new PostgresGoodsReceiptRepository(uow.transaction as DatabaseTransaction)),
      reportStockCountDiscrepancy: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        reportStockCountDiscrepancy(context, input, new PostgresGoodsReceiptRepository(uow.transaction as DatabaseTransaction)),
      getStockCountDiscrepancy: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getStockCountDiscrepancy(context, input, new PostgresGoodsReceiptRepository(uow.transaction as DatabaseTransaction)),
      registerReceivingOrder: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        registerReceivingOrder(context, input, new PostgresGoodsReceiptRepository(uow.transaction as DatabaseTransaction)),
      recordGoodsReceipt: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        recordGoodsReceipt(context, input, new PostgresGoodsReceiptRepository(uow.transaction as DatabaseTransaction)),
      getReceivingOrderStatus: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getReceivingOrderStatus(context, input, new PostgresGoodsReceiptRepository(uow.transaction as DatabaseTransaction)),
      reviewSupplierInvoice: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        reviewSupplierInvoice(context, input, new PostgresSupplierInvoiceReviewRepository(uow.transaction as DatabaseTransaction)),
      getSupplierInvoiceReview: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getSupplierInvoiceReview(context, input, new PostgresSupplierInvoiceReviewRepository(uow.transaction as DatabaseTransaction)),
      configurePurchaseApprovalLimit: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        configurePurchaseApprovalLimit(context, input, new PostgresBusinessNeedRequestRepository(uow.transaction as DatabaseTransaction)),
      rejectPurchaseOutsideAuthority: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        rejectPurchaseOutsideAuthority(context, input, new PostgresBusinessNeedRequestRepository(uow.transaction as DatabaseTransaction)),
      getOwnRejectedPurchaseRequest: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getOwnRejectedPurchaseRequest(context, input, new PostgresBusinessNeedRequestRepository(uow.transaction as DatabaseTransaction)),
      returnPurchaseRequest: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        returnPurchaseRequest(context, input, new PostgresBusinessNeedRequestRepository(uow.transaction as DatabaseTransaction)),
      getOwnReturnedPurchaseRequest: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getOwnReturnedPurchaseRequest(context, input, new PostgresBusinessNeedRequestRepository(uow.transaction as DatabaseTransaction)),
      approvePurchaseRequest: async (
        context: Parameters<typeof approvePurchaseRequest>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => approvePurchaseRequest(context, input, new PostgresBusinessNeedRequestRepository(uow.transaction as DatabaseTransaction)),
      submitBusinessNeedRequest: async (
        context: Parameters<typeof submitBusinessNeedRequest>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => submitBusinessNeedRequest(
        context,
        input,
        new PostgresBusinessNeedRequestRepository(uow.transaction as DatabaseTransaction),
      ),
      assignBusinessNeedRequest: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        assignBusinessNeedRequest(context, input, new PostgresBusinessNeedRequestRepository(uow.transaction as DatabaseTransaction)),
      getAssignedBusinessNeedRequestQueue: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getAssignedBusinessNeedRequestQueue(context, input, new PostgresBusinessNeedRequestRepository(uow.transaction as DatabaseTransaction)),
      getAssignedBusinessNeedRequest: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getAssignedBusinessNeedRequest(context, input, new PostgresBusinessNeedRequestRepository(uow.transaction as DatabaseTransaction)),
      proposeSupplier: async (
        context: Parameters<typeof proposeSupplier>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => proposeSupplier(
        context,
        input,
        new PostgresSupplierProposalRepository(uow.transaction as DatabaseTransaction),
      ),
    },
  } as const;
}
