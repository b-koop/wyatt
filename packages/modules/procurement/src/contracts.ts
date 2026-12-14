import type { OrganizationId, PrincipalId } from '@wyatt/kernel';

export interface SubmitBusinessNeedRequestInput {
  readonly item: string;
  readonly quantity: number;
  readonly workSite: string;
  readonly requestingTeam?: string;
  readonly requestedDeliveryDate: string;
  readonly purpose: string;
  readonly estimatedCost?: { readonly amountMinor: number; readonly currency: string };
  readonly priorCommitmentMadeWithoutApproval?: boolean;
}

export interface AssignBusinessNeedRequestInput {
  readonly requestId: string;
  readonly approverPrincipalId: PrincipalId;
}

export interface AssignedBusinessNeedRequest {
  readonly id: string;
  readonly item: string;
  readonly quantity: number;
  readonly workSite: string;
  readonly requestingTeam?: string;
  readonly purpose: string;
  readonly requesterPrincipalId: PrincipalId;
  readonly status: 'pending_review';
  readonly createdAt: Date;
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

export interface SupplierInvoiceLine {
  readonly quantity: number;
  readonly unitPriceMinor: number;
}

export interface ReviewSupplierInvoiceInput {
  readonly purchaseOrderReference: string;
  readonly currency: string;
  readonly order: SupplierInvoiceLine;
  readonly receipt: SupplierInvoiceLine;
  readonly invoice: SupplierInvoiceLine;
}

export interface SupplierInvoiceReview extends ReviewSupplierInvoiceInput {
  readonly id: string;
  readonly reviewedAt: Date;
  readonly status: 'requires_review' | 'matched';
  readonly paymentApproved: false;
  readonly mismatches: readonly {
    readonly source: 'order' | 'receipt';
    readonly field: 'quantity' | 'unitPriceMinor';
    readonly expected: number;
    readonly invoiced: number;
  }[];
}

export interface RegisterReceivingOrderInput {
  readonly orderReference: string;
  readonly itemReference: string;
  readonly orderedQuantity: number;
}

export interface RecordGoodsReceiptInput {
  readonly orderReference: string;
  readonly receiptReference: string;
  readonly acceptedQuantity: number;
  readonly disputedQuantity?: number;
}

export interface GoodsReceipt extends RecordGoodsReceiptInput {
  readonly receivedAt: Date;
}

export interface ReceivingOrderStatus extends RegisterReceivingOrderInput {
  readonly receipts: readonly GoodsReceipt[];
  readonly outstandingQuantity: number;
  readonly receivedStockQuantity: string;
}

export interface ReportStockCountDiscrepancyInput {
  readonly countReference: string;
  readonly orderReference: string;
  readonly countedQuantity: number;
}

export interface StockCountDiscrepancy extends ReportStockCountDiscrepancyInput {
  readonly itemReference: string;
  readonly recordedStockQuantity: string;
  readonly difference: string;
  readonly status: 'pending_investigation';
  readonly reportedAt: Date;
}

export interface ReceivingSafetyHoldKey {
  readonly orderReference: string;
  readonly holdReference: string;
}

export interface PlaceReceivingSafetyHoldInput extends ReceivingSafetyHoldKey {
  readonly hazard: string;
  readonly procedureReference: string;
}

export interface ClearReceivingSafetyHoldInput extends ReceivingSafetyHoldKey {
  readonly clearanceReference: string;
}

export interface ReceivingSafetyHold extends PlaceReceivingSafetyHoldInput {
  readonly reportedAt: Date;
  readonly clearance?: { readonly clearanceReference: string; readonly clearedAt: Date };
}

export interface SupplierEvaluationCriterion {
  readonly reference: string;
  readonly description: string;
}

export interface SupplierEvaluationResponse {
  readonly supplierReference: string;
  readonly responseReference: string;
  readonly assessments: readonly {
    readonly criterionReference: string;
    readonly evidenceReference: string;
    readonly finding: string;
  }[];
}

export interface RecordSupplierEvaluationInput {
  readonly evaluationReference: string;
  readonly quotationRequestReference: string;
  readonly requirement: string;
  readonly criteria: readonly SupplierEvaluationCriterion[];
  readonly responses: readonly SupplierEvaluationResponse[];
  readonly recommendation: { readonly supplierReference: string; readonly reason: string };
}

export interface SupplierEvaluation extends RecordSupplierEvaluationInput {
  readonly recordedAt: Date;
}

export interface EscalateSupplierRiskFindingInput {
  readonly findingReference: string;
  readonly supplierId: string;
  readonly reviewerPrincipalId: string;
  readonly allegation: string;
  readonly evidenceReferences: readonly string[];
  readonly plannedAssessment: string;
}

export interface SupplierRiskFinding extends EscalateSupplierRiskFindingInput {
  readonly status: 'pending_due_diligence';
  readonly recordedAt: Date;
}

export interface RecordSupplierDeliveryFailureInput {
  readonly failureReference: string;
  readonly orderReference: string;
  readonly supplierId: string;
  readonly agreedDeliveryDate: string;
  readonly operationalImpact: string;
  readonly supplierResponse: string;
}

export interface SupplierDeliveryFailure extends RecordSupplierDeliveryFailureInput {
  readonly recoveryDecision: 'unresolved';
  readonly recordedAt: Date;
}

export interface RecordSupplierEvidenceInput {
  readonly supplierId: string;
  readonly evidenceReference: string;
  readonly evidenceType: string;
  readonly required: boolean;
  readonly validThrough: string;
}

export interface SupplierEvidenceReview {
  readonly supplierId: string;
  readonly reviewedOn: string;
  readonly evidence: readonly (Omit<RecordSupplierEvidenceInput, 'supplierId'> & {
    readonly status: 'current' | 'expired';
  })[];
  readonly purchasingRestrictionDecision: 'unresolved';
}

export interface AssignOrderToSupplierInput {
  readonly orderReference: string;
  readonly supplierPrincipalId: string;
}

export interface ConfirmSupplierOrderInput {
  readonly orderReference: string;
  readonly deliveryDate: string;
}

export interface SupplierOrder {
  readonly orderReference: string;
  readonly itemReference: string;
  readonly orderedQuantity: number;
  readonly confirmation?: { readonly deliveryDate: string; readonly confirmedAt: Date };
  readonly deliveryDelays?: readonly { readonly revisedDeliveryDate: string; readonly reportedAt: Date }[];
}

export interface ReportSupplierOrderDelayInput {
  readonly orderReference: string;
  readonly revisedDeliveryDate: string;
}

export interface SubmitDeliveredGoodsInvoiceInput {
  readonly orderReference: string;
  readonly receiptReference: string;
  readonly invoiceReference: string;
  readonly invoicedQuantity: number;
  readonly amountMinor: number;
  readonly currency: string;
}

export interface DeliveredGoodsInvoice extends SubmitDeliveredGoodsInvoiceInput {
  readonly id: string;
  readonly acceptedReceiptQuantity: number;
  readonly orderedQuantity: number;
  readonly status: 'pending_review';
  readonly submittedAt: Date;
}
