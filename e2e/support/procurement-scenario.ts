import { randomUUID } from 'node:crypto';
import { createDatabase, withOrganization, type Database } from '@wyatt/db';
import { migrateModule } from '@wyatt/db/migrate';
import type { ExecutionContext, Result } from '@wyatt/kernel';
import { organizationMigrations } from '@wyatt/organization/migrations';
import type { EscalateSupplierRiskFindingInput, RecordSupplierDeliveryFailureInput, RecordSupplierEvaluationInput } from '@wyatt/procurement';
import { procurementMigrations } from '@wyatt/procurement/migrations';
import { createWyattApplication, type WyattApplication } from '@wyatt/service';

export class ProcurementScenario {
  private ownerDatabase?: Database;
  private database?: Database;
  private wyatt?: WyattApplication;
  private context?: ExecutionContext;
  private created = false;
  private result?: Result<unknown>;
  private supplierProposalResult?: Result<unknown>;
  readonly request = {
    item: 'safety glasses',
    quantity: 12,
    workSite: 'North Plant',
    requestedDeliveryDate: '2026-01-15',
    purpose: 'Replace damaged protective equipment',
  };
  readonly supplierProposal = {
    businessIdentity: 'North Star Safety Supplies',
    contactDetails: 'Morgan Lee, morgan@example.test',
  };

  async setUpRequester(permission = 'procurement.request.create'): Promise<void> {
    const ownerUrl = process.env.DATABASE_OWNER_URL;
    const appUrl = process.env.DATABASE_APP_URL;
    if (!ownerUrl || !appUrl) throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for procurement scenarios');
    await migrateModule(ownerUrl, 'organization', organizationMigrations);
    await migrateModule(ownerUrl, 'procurement', procurementMigrations);
    this.ownerDatabase = createDatabase(ownerUrl);
    this.database = createDatabase(appUrl);
    this.wyatt = createWyattApplication({ database: this.database, organizationBaseDomain: 'example.test' });
    const creator = {
      id: randomUUID() as ExecutionContext['principal']['id'],
      kind: 'user' as const,
      permissions: ['organization.create'],
    };
    const workspace = await this.wyatt.bootstrap.organization.createWorkspace(creator, {
      name: 'Procurement Workspace',
      primaryOperatingJurisdiction: 'United States',
    });
    if (!workspace.ok) throw new Error('Given step must create the procurement organization');
    this.created = true;
    this.context = {
      organizationId: workspace.value.id,
      principal: {
        id: randomUUID() as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: [permission],
      },
      now: new Date('2026-01-01T00:00:00.000Z'),
    };
  }
  async setUpBuyer(): Promise<void> {
    await this.setUpRequester('procurement.supplier.propose');
  }


  private readonly orderSupplierId = randomUUID() as ExecutionContext['principal']['id'];
  readonly supplierOrderDeliveryDate = '2026-01-10';

  async setUpSupplierOrder(orderNumber: number, quantity: number) {
    await this.setUpReceivingOrder(orderNumber, quantity);
    const { wyatt, context, receivingOrderReference } = this;
    if (!wyatt || !context || !receivingOrderReference) throw new Error('Expected the order for supplier assignment');
    const assigned = await wyatt.modules.procurement.assignOrderToSupplier({
      ...context,
      principal: { ...context.principal, permissions: ['procurement.supplier_order.assign'] },
    }, { orderReference: receivingOrderReference, supplierPrincipalId: this.orderSupplierId });
    if (!assigned.ok) throw new Error('Expected the supplier to be assigned to the order');
  }

  async readSupplierOrder(asBuyer: boolean, assigned = true) {
    const { wyatt, context, receivingOrderReference } = this;
    if (!wyatt || !context || !receivingOrderReference) throw new Error('Expected an assigned supplier order');
    return wyatt.modules.procurement.getSupplierOrder({
      ...context,
      principal: {
        ...context.principal,
        id: asBuyer ? context.principal.id : assigned ? this.orderSupplierId : randomUUID() as ExecutionContext['principal']['id'],
        permissions: [asBuyer ? 'procurement.supplier_order.read' : 'procurement.supplier_order.read.own'],
      },
    }, { orderReference: receivingOrderReference });
  }

  async confirmSupplierOrder(assigned: boolean, deliveryDate = this.supplierOrderDeliveryDate) {
    const { wyatt, context, receivingOrderReference } = this;
    if (!wyatt || !context || !receivingOrderReference) throw new Error('Expected an assigned supplier order');
    return wyatt.modules.procurement.confirmSupplierOrder({
      ...context,
      principal: {
        ...context.principal,
        id: assigned ? this.orderSupplierId : randomUUID() as ExecutionContext['principal']['id'],
        permissions: ['procurement.supplier_order.confirm.own'],
      },
    }, { orderReference: receivingOrderReference, deliveryDate });
  }

  private deliveredInvoiceId?: string;
  deliveredInvoiceReference?: string;
  readonly deliveredInvoiceUnitAmount = 1000;

  async setUpDeliveredGoodsInvoice(orderNumber: number, ordered: number, delivered: number) {
    await this.setUpSupplierOrder(orderNumber, ordered);
    const receipt = await this.receiveGoods(delivered);
    if (!receipt.ok) throw new Error('Expected accepted goods on a recorded receipt');
  }

  async submitDeliveredGoodsInvoice(invoicedQuantity: number, invoiceReference = 'INVOICE-901', assigned = true) {
    const { wyatt, context, receivingOrderReference } = this;
    if (!wyatt || !context || !receivingOrderReference) throw new Error('Expected an assigned order with a receipt');
    const result = await wyatt.modules.procurement.submitDeliveredGoodsInvoice({
      ...context,
      principal: {
        ...context.principal,
        id: assigned ? this.orderSupplierId : randomUUID() as ExecutionContext['principal']['id'],
        permissions: ['procurement.delivered_goods_invoice.submit.own'],
      },
    }, {
      orderReference: receivingOrderReference,
      receiptReference: this.receiptReference,
      invoiceReference,
      invoicedQuantity,
      amountMinor: invoicedQuantity * this.deliveredInvoiceUnitAmount,
      currency: 'USD',
    });
    if (result.ok) {
      this.deliveredInvoiceId = result.value;
      this.deliveredInvoiceReference = invoiceReference;
    }
    return result;
  }

  async readDeliveredGoodsInvoice(authorized = true) {
    const { wyatt, context, deliveredInvoiceId } = this;
    if (!wyatt || !context || !deliveredInvoiceId) throw new Error('Expected a submitted invoice');
    return wyatt.modules.procurement.getDeliveredGoodsInvoiceForReview(authorized ? {
      ...context,
      principal: { ...context.principal, permissions: ['procurement.delivered_goods_invoice.review'] },
    } : context, { invoiceId: deliveredInvoiceId });
  }

  readonly revisedSupplierDeliveryDate = '2026-01-13';

  async reportSupplierDeliveryDelay(assigned: boolean, revisedDeliveryDate = this.revisedSupplierDeliveryDate) {
    const { wyatt, context, receivingOrderReference } = this;
    if (!wyatt || !context || !receivingOrderReference) throw new Error('Expected an assigned supplier order');
    return wyatt.modules.procurement.reportSupplierOrderDelay({
      ...context,
      principal: {
        ...context.principal,
        id: assigned ? this.orderSupplierId : randomUUID() as ExecutionContext['principal']['id'],
        permissions: ['procurement.supplier_order.delay.report.own'],
      },
    }, { orderReference: receivingOrderReference, revisedDeliveryDate });
  }

  supplierEvidenceId?: string;
  supplierEvidenceReview?: Result<unknown>;
  readonly expiredInsurance = { evidenceReference: 'INS-EXPIRED', evidenceType: 'insurance', required: true, validThrough: '2025-12-31' };
  readonly currentInsurance = { evidenceReference: 'INS-VALID-THROUGH-TODAY', evidenceType: 'insurance', required: true, validThrough: '2026-01-01' };

  async setUpSupplierEvidence() {
    await this.setUpBuyer();
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected an organization for the supplier');
    const proposed = await wyatt.modules.procurement.proposeSupplier(context, this.supplierProposal);
    if (!proposed.ok) throw new Error('Expected the supplier to be registered');
    const supplierId = proposed.value.id;
    this.supplierEvidenceId = supplierId;
    const recorder = {
      ...context,
      principal: { ...context.principal, permissions: ['procurement.supplier_evidence.record'] },
    };
    const expired = await wyatt.modules.procurement.recordSupplierEvidence(recorder, { supplierId, ...this.expiredInsurance });
    const current = await wyatt.modules.procurement.recordSupplierEvidence(recorder, { supplierId, ...this.currentInsurance });
    if (!expired.ok || !current.ok) throw new Error('Expected both supplier evidence records to be saved');
  }

  async reviewSupplierEvidence(authorized = true) {
    const { wyatt, context, supplierEvidenceId } = this;
    if (!wyatt || !context || !supplierEvidenceId) throw new Error('Expected supplier evidence to be recorded first');
    const result = await wyatt.modules.procurement.reviewSupplierEvidence(authorized ? {
      ...context,
      principal: { ...context.principal, permissions: ['procurement.supplier_evidence.review'] },
    } : context, { supplierId: supplierEvidenceId });
    if (authorized) this.supplierEvidenceReview = result;
    return result;
  }

  supplierDeliveryFailure?: RecordSupplierDeliveryFailureInput;

  async setUpSupplierDeliveryFailure() {
    await this.setUpReceivingOrder(104, 12);
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected the affected receiving order');
    const proposal = await wyatt.modules.procurement.proposeSupplier({
      ...context,
      principal: { ...context.principal, permissions: ['procurement.supplier.propose'] },
    }, this.supplierProposal);
    if (!proposal.ok) throw new Error('Expected the supplier to be recorded');
    this.supplierDeliveryFailure = {
      failureReference: 'DELIVERY-ISSUE-104',
      orderReference: 'PO-104',
      supplierId: proposal.value.id,
      agreedDeliveryDate: '2025-12-30',
      operationalImpact: 'North Plant inspection work needs the ordered safety equipment',
      supplierResponse: 'Supplier reported a carrier delay and is checking the replacement date',
    };
  }

  async recordSupplierDeliveryFailure(authorized = true, overrides: Partial<RecordSupplierDeliveryFailureInput> = {}) {
    const { wyatt, context, supplierDeliveryFailure } = this;
    if (!wyatt || !context || !supplierDeliveryFailure) throw new Error('Expected the affected delivery');
    return wyatt.modules.procurement.recordSupplierDeliveryFailure(authorized ? {
      ...context,
      principal: { ...context.principal, permissions: ['procurement.supplier_delivery_failure.record'] },
    } : context, { ...supplierDeliveryFailure, ...overrides });
  }

  async readSupplierDeliveryFailure() {
    const { wyatt, context, supplierDeliveryFailure } = this;
    if (!wyatt || !context || !supplierDeliveryFailure) throw new Error('Expected the affected delivery');
    return wyatt.modules.procurement.getSupplierDeliveryFailure({
      ...context,
      principal: { ...context.principal, permissions: ['procurement.supplier_delivery_failure.read'] },
    }, { failureReference: supplierDeliveryFailure.failureReference });
  }

  supplierRiskFinding?: EscalateSupplierRiskFindingInput;

  async setUpSupplierRiskFinding() {
    await this.setUpBuyer();
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected a supplier organization');
    const proposal = await wyatt.modules.procurement.proposeSupplier(context, this.supplierProposal);
    if (!proposal.ok) throw new Error('Expected a supplier record for due diligence');
    this.supplierRiskFinding = {
      findingReference: 'SUPPLIER-RISK-201',
      supplierId: proposal.value.id,
      reviewerPrincipalId: randomUUID(),
      allegation: 'A supplier review identified a credible allegation of unpaid overtime',
      evidenceReferences: ['DUE-DILIGENCE-REPORT-201'],
      plannedAssessment: 'Assess the report with the responsible due-diligence team',
    };
  }

  async escalateSupplierRisk(authorized = true, evidenceReferences = this.supplierRiskFinding?.evidenceReferences) {
    const { wyatt, context, supplierRiskFinding } = this;
    if (!wyatt || !context || !supplierRiskFinding || !evidenceReferences) throw new Error('Expected a supplier risk finding');
    return wyatt.modules.procurement.escalateSupplierRiskFinding(authorized ? {
      ...context,
      principal: { ...context.principal, permissions: ['procurement.supplier_risk.escalate'] },
    } : context, { ...supplierRiskFinding, evidenceReferences });
  }

  async readSupplierRiskFinding(assigned: boolean) {
    const { wyatt, context, supplierRiskFinding } = this;
    if (!wyatt || !context || !supplierRiskFinding) throw new Error('Expected a supplier risk finding');
    return wyatt.modules.procurement.getAssignedSupplierRiskFinding({
      ...context,
      principal: {
        id: (assigned ? supplierRiskFinding.reviewerPrincipalId : randomUUID()) as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: ['procurement.supplier_risk.review'],
      },
    }, { findingReference: supplierRiskFinding.findingReference });
  }

  readonly supplierEvaluation: RecordSupplierEvaluationInput = {
    evaluationReference: 'EVAL-410',
    quotationRequestReference: 'RFQ-410',
    requirement: 'Supply twelve pairs of safety glasses for North Plant',
    criteria: [
      { reference: 'specification', description: 'Meets the published equipment specification' },
      { reference: 'delivery', description: 'Can deliver by the requested date' },
    ],
    responses: [
      {
        supplierReference: 'SUP-NORTH',
        responseReference: 'QUOTE-NORTH-410',
        assessments: [
          { criterionReference: 'specification', evidenceReference: 'NORTH-DATASHEET', finding: 'Meets specification' },
          { criterionReference: 'delivery', evidenceReference: 'NORTH-QUOTE-SCHEDULE', finding: 'Can deliver on time' },
        ],
      },
      {
        supplierReference: 'SUP-WEST',
        responseReference: 'QUOTE-WEST-410',
        assessments: [
          { criterionReference: 'specification', evidenceReference: 'WEST-DATASHEET', finding: 'Meets specification' },
          { criterionReference: 'delivery', evidenceReference: 'WEST-QUOTE-SCHEDULE', finding: 'Delivery after deadline' },
        ],
      },
    ],
    recommendation: { supplierReference: 'SUP-NORTH', reason: 'Meets both the specification and delivery date' },
  };

  async recordSupplierEvaluation(input = this.supplierEvaluation, authorized = true) {
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected a supplier evaluation organization');
    return wyatt.modules.procurement.recordSupplierEvaluation(authorized ? context : {
      ...context,
      principal: { ...context.principal, permissions: ['procurement.supplier_evaluation.read'] },
    }, input);
  }

  async readSupplierEvaluation() {
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected a supplier evaluation organization');
    return wyatt.modules.procurement.getSupplierEvaluation({
      ...context,
      principal: { ...context.principal, permissions: ['procurement.supplier_evaluation.read'] },
    }, { evaluationReference: this.supplierEvaluation.evaluationReference });
  }

  private receivingOrderReference?: string;
  readonly receiptReference = 'DELIVERY-901';

  async setUpReceivingOrder(orderNumber: number, orderedQuantity: number) {
    await this.setUpRequester('procurement.receiving.order.register');
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected a receiving organization');
    const orderReference = `PO-${orderNumber}`;
    const result = await wyatt.modules.procurement.registerReceivingOrder(context, {
      orderReference, itemReference: 'SAFETY-GLASSES', orderedQuantity,
    });
    if (!result.ok) throw new Error('Expected the receiving order to be registered');
    this.receivingOrderReference = orderReference;
  }

  async receiveGoods(acceptedQuantity: number, receiptReference = this.receiptReference, authorized = true, disputedQuantity = 0) {
    const { wyatt, context, receivingOrderReference } = this;
    if (!wyatt || !context || !receivingOrderReference) throw new Error('An order must be registered before receipt');
    return wyatt.modules.procurement.recordGoodsReceipt(authorized ? {
      ...context,
      principal: { ...context.principal, permissions: ['procurement.receiving.receipt.record'] },
    } : context, { orderReference: receivingOrderReference, receiptReference, acceptedQuantity, disputedQuantity });
  }

  readonly unloadingHold = {
    orderReference: 'PO-104',
    holdReference: 'DOCK-HOLD-104',
    hazard: 'Trailer can move during unloading',
    procedureReference: 'SITE-DOCK-PROCEDURE',
  };
  readonly unloadingClearanceReference = 'SITE-DOCK-CLEARANCE-104';

  async placeUnloadingHold() {
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected a receiving order before reporting a hazard');
    return wyatt.modules.procurement.placeReceivingSafetyHold({
      ...context,
      principal: { ...context.principal, permissions: ['procurement.receiving.safety_hold.place'] },
    }, this.unloadingHold);
  }

  async clearUnloadingHold(authorized: boolean, clearanceReference = this.unloadingClearanceReference) {
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected a receiving order before recording clearance');
    const { orderReference, holdReference } = this.unloadingHold;
    return wyatt.modules.procurement.clearReceivingSafetyHold({
      ...context,
      principal: authorized ? {
        ...context.principal,
        id: randomUUID() as ExecutionContext['principal']['id'],
        permissions: ['procurement.receiving.safety_hold.clear'],
      } : { ...context.principal, permissions: ['procurement.receiving.safety_hold.place'] },
    }, { orderReference, holdReference, clearanceReference });
  }

  async readUnloadingHold() {
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected a receiving order before reading the hold');
    const { orderReference, holdReference } = this.unloadingHold;
    return wyatt.modules.procurement.getReceivingSafetyHold({
      ...context,
      principal: { ...context.principal, permissions: ['procurement.receiving.order.read'] },
    }, { orderReference, holdReference });
  }

  readonly stockCountReference = 'COUNT-710';
  private countedStock?: number;

  async setUpStockCount(counted: number, recorded: number) {
    await this.setUpReceivingOrder(104, recorded);
    const receipt = await this.receiveGoods(recorded);
    if (!receipt.ok) throw new Error('Expected the recorded stock to be received');
    this.countedStock = counted;
  }

  async reportStockCount(authorized = true, countedQuantity = this.countedStock, countReference = this.stockCountReference) {
    const { wyatt, context, receivingOrderReference } = this;
    if (!wyatt || !context || !receivingOrderReference || countedQuantity === undefined) {
      throw new Error('Expected the stock count and receiving order');
    }
    return wyatt.modules.procurement.reportStockCountDiscrepancy(authorized ? {
      ...context,
      principal: { ...context.principal, permissions: ['procurement.stock_count.report'] },
    } : context, { orderReference: receivingOrderReference, countReference, countedQuantity });
  }

  async readStockCountDiscrepancy() {
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected the stock count organization');
    return wyatt.modules.procurement.getStockCountDiscrepancy({
      ...context,
      principal: { ...context.principal, permissions: ['procurement.stock_count.read'] },
    }, { countReference: this.stockCountReference });
  }

  private damagedDelivery?: { acceptedQuantity: number; disputedQuantity: number };

  async setUpDamagedDelivery(deliveredQuantity: number, damagedQuantity: number) {
    await this.setUpReceivingOrder(104, deliveredQuantity);
    this.damagedDelivery = { acceptedQuantity: deliveredQuantity - damagedQuantity, disputedQuantity: damagedQuantity };
  }

  async receiveDamagedDelivery() {
    const { damagedDelivery } = this;
    if (!damagedDelivery) throw new Error('Expected delivered and damaged quantities');
    return this.receiveGoods(damagedDelivery.acceptedQuantity, this.receiptReference, true, damagedDelivery.disputedQuantity);
  }

  async readReceivingOrder() {
    const { wyatt, context, receivingOrderReference } = this;
    if (!wyatt || !context || !receivingOrderReference) throw new Error('Expected a registered receiving order');
    return wyatt.modules.procurement.getReceivingOrderStatus({
      ...context,
      principal: { ...context.principal, permissions: ['procurement.receiving.order.read'] },
    }, { orderReference: receivingOrderReference });
  }

  private invoiceOrderReference?: string;
  private invoiceReceipt?: { quantity: number; unitPriceMinor: number };
  private invoiceLine?: { quantity: number; unitPriceMinor: number };
  private supplierInvoiceReviewId?: string;
  supplierInvoiceReview?: Result<unknown>;

  async setUpSupplierInvoiceReview(orderNumber: number, receivedQuantity: number, receiptUnitPrice: number) {
    await this.setUpRequester('procurement.supplier_invoice.review');
    this.invoiceOrderReference = `PO-${orderNumber}`;
    this.invoiceReceipt = { quantity: receivedQuantity, unitPriceMinor: receiptUnitPrice * 100 };
  }

  recordSupplierInvoiceLine(quantity: number, unitPrice: number) {
    this.invoiceLine = { quantity, unitPriceMinor: unitPrice * 100 };
  }

  async reviewSupplierInvoice(authorized = true) {
    const { wyatt, context, invoiceOrderReference, invoiceReceipt, invoiceLine } = this;
    if (!wyatt || !context || !invoiceOrderReference || !invoiceReceipt || !invoiceLine) {
      throw new Error('The order reference, receipt, and invoice must be present before review');
    }
    const result = await wyatt.modules.procurement.reviewSupplierInvoice(authorized ? context : {
      ...context, principal: { ...context.principal, permissions: [] },
    }, {
      purchaseOrderReference: invoiceOrderReference,
      currency: 'USD',
      order: { quantity: 10, unitPriceMinor: invoiceReceipt.unitPriceMinor },
      receipt: invoiceReceipt,
      invoice: invoiceLine,
    });
    if (result.ok) {
      this.supplierInvoiceReviewId = result.value.id;
      this.supplierInvoiceReview = result;
    }
    return result;
  }

  async readSupplierInvoiceReview() {
    const { wyatt, context, supplierInvoiceReviewId } = this;
    if (!wyatt || !context || !supplierInvoiceReviewId) throw new Error('Expected the saved invoice review first');
    return wyatt.modules.procurement.getSupplierInvoiceReview(context, { reviewId: supplierInvoiceReviewId });
  }

  private purchaseRequestId?: string;
  private purchaseApprover?: ExecutionContext;
  purchaseApproval?: Result<unknown>;
  rejectedSelfApproval?: Result<unknown>;
  rejectedUnauthorizedApproval?: Result<unknown>;
  rejectedIncompleteApproval?: Result<unknown>;
  repeatedPurchaseApproval?: Result<unknown>;
  readonly estimatedCost = { amountMinor: 9600, currency: 'USD' };

  async submitCostedPurchaseRequest(quantity: number): Promise<void> {
    await this.setUpRequester();
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Given steps must establish the requester');
    const result = await wyatt.modules.procurement.submitBusinessNeedRequest(context, {
      ...this.request,
      quantity,
      estimatedCost: this.estimatedCost,
    });
    if (!result.ok) throw new Error(`Complete purchase request was not recorded: ${result.error.code}`);
    this.purchaseRequestId = result.value.id;
  }

  authorizePurchaseApprover(): void {
    if (!this.context) throw new Error('Given steps must establish the purchase request');
    this.purchaseApprover = {
      ...this.context,
      principal: {
        id: randomUUID() as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: ['procurement.request.approve'],
      },
    };
  }

  async approveCompletePurchaseRequest(): Promise<void> {
    const { wyatt, context, purchaseApprover, purchaseRequestId } = this;
    if (!wyatt || !context || !purchaseApprover || !purchaseRequestId) {
      throw new Error('Given steps must establish the request and authorized approver');
    }
    const input = { requestId: purchaseRequestId };
    const incomplete = await wyatt.modules.procurement.submitBusinessNeedRequest(context, this.request);
    if (!incomplete.ok) throw new Error('Given steps must submit an uncosted request for review');
    this.rejectedIncompleteApproval = await wyatt.modules.procurement.approvePurchaseRequest(purchaseApprover, {
      requestId: incomplete.value.id,
    });
    this.rejectedUnauthorizedApproval = await wyatt.modules.procurement.approvePurchaseRequest(context, input);
    this.rejectedSelfApproval = await wyatt.modules.procurement.approvePurchaseRequest({
      ...context,
      principal: { ...context.principal, permissions: purchaseApprover.principal.permissions },
    }, input);
    this.purchaseApproval = await wyatt.modules.procurement.approvePurchaseRequest(purchaseApprover, input);
    this.repeatedPurchaseApproval = await wyatt.modules.procurement.approvePurchaseRequest({
      ...purchaseApprover,
      now: new Date('2026-01-02T00:00:00.000Z'),
    }, input);
  }

  async readPurchaseRequestApproval() {
    const { database, purchaseApprover, purchaseRequestId } = this;
    if (!database || !purchaseApprover || !purchaseRequestId) throw new Error('Given steps must establish the purchase request');
    return withOrganization(database, purchaseApprover, async (_transaction, client) => {
      const result = await client.query(
        `SELECT status, approved_by_principal_id AS "approvedByPrincipalId", approved_at AS "approvedAt",
          estimated_cost_minor::text AS "amountMinor", estimated_cost_currency AS currency
         FROM procurement.business_need_requests
         WHERE organization_id = $1 AND id = $2`,
        [purchaseApprover.organizationId, purchaseRequestId],
      );
      return result.rows[0];
    });
  }

  get expectedPurchaseApproval() {
    return { approvedByPrincipalId: this.purchaseApprover?.principal.id, approvedAt: this.purchaseApprover?.now };
  }

  readonly missingSpecification = 'Provide the required impact-protection rating for the safety glasses.';
  purchaseReturn?: Result<unknown>;
  requesterClarification?: Result<unknown>;
  otherRequesterClarification?: Result<unknown>;
  approvalAfterReturn?: Result<unknown>;

  async returnPurchaseRequestForClarification(): Promise<void> {
    const { wyatt, context, purchaseRequestId } = this;
    if (!wyatt || !context || !purchaseRequestId) throw new Error('Given steps must establish the purchase request');
    const reviewer = {
      ...context,
      principal: {
        id: randomUUID() as ExecutionContext['principal']['id'],
        kind: 'user' as const,
        permissions: ['procurement.request.return', 'procurement.request.approve'],
      },
    };
    const input = { requestId: purchaseRequestId };
    this.purchaseReturn = await wyatt.modules.procurement.returnPurchaseRequest(reviewer, {
      ...input,
      clarificationReason: this.missingSpecification,
    });
    const requester = {
      ...context,
      principal: { ...context.principal, permissions: ['procurement.request.read.own'] },
    };
    this.requesterClarification = await wyatt.modules.procurement.getOwnReturnedPurchaseRequest(requester, input);
    this.otherRequesterClarification = await wyatt.modules.procurement.getOwnReturnedPurchaseRequest({
      ...requester,
      principal: { ...requester.principal, id: reviewer.principal.id },
    }, input);
    this.approvalAfterReturn = await wyatt.modules.procurement.approvePurchaseRequest(reviewer, input);
  }

  private delegatedReviewer?: ExecutionContext;
  purchaseRejection?: Result<unknown>;
  requesterRejection?: Result<unknown>;
  outsiderRejection?: Result<unknown>;
  refusedOverLimitApproval?: Result<unknown>;
  refusedAtLimitRejection?: Result<unknown>;
  atLimitApproval?: Result<unknown>;

  async setUpPurchaseOutsideAuthority(): Promise<void> {
    await this.submitCostedPurchaseRequest(12);
    const { context, wyatt } = this;
    if (!context || !wyatt) throw new Error('Given steps must establish the purchase request');
    this.delegatedReviewer = {
      ...context,
      principal: {
        id: randomUUID() as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: ['procurement.request.approve', 'procurement.request.reject'],
      },
    };
    const limit = await wyatt.modules.procurement.configurePurchaseApprovalLimit({
      ...context,
      principal: {
        id: randomUUID() as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: ['procurement.approval_limit.configure'],
      },
    }, {
      approverPrincipalId: this.delegatedReviewer.principal.id,
      currency: this.estimatedCost.currency,
      maximumAmountMinor: this.estimatedCost.amountMinor - 1,
    });
    if (!limit.ok) throw new Error(`Delegated approval limit was not recorded: ${limit.error.code}`);
  }

  async rejectPurchaseOutsideAuthority(): Promise<void> {
    const { context, wyatt, purchaseRequestId, delegatedReviewer } = this;
    if (!context || !wyatt || !purchaseRequestId || !delegatedReviewer) throw new Error('Given steps must establish delegated authority');
    const input = { requestId: purchaseRequestId };
    const atLimit = await wyatt.modules.procurement.submitBusinessNeedRequest(context, {
      ...this.request,
      estimatedCost: { ...this.estimatedCost, amountMinor: this.estimatedCost.amountMinor - 1 },
    });
    if (!atLimit.ok) throw new Error('Given steps must establish a request at the exact limit');
    this.refusedAtLimitRejection = await wyatt.modules.procurement.rejectPurchaseOutsideAuthority(delegatedReviewer, {
      requestId: atLimit.value.id,
    });
    this.atLimitApproval = await wyatt.modules.procurement.approvePurchaseRequest(delegatedReviewer, {
      requestId: atLimit.value.id,
    });
    this.refusedOverLimitApproval = await wyatt.modules.procurement.approvePurchaseRequest(delegatedReviewer, input);
    this.purchaseRejection = await wyatt.modules.procurement.rejectPurchaseOutsideAuthority(delegatedReviewer, input);
    const requester = {
      ...context,
      principal: { ...context.principal, permissions: ['procurement.request.read.own'] },
    };
    this.requesterRejection = await wyatt.modules.procurement.getOwnRejectedPurchaseRequest(requester, input);
    this.outsiderRejection = await wyatt.modules.procurement.getOwnRejectedPurchaseRequest({
      ...requester,
      principal: { ...requester.principal, id: delegatedReviewer.principal.id },
    }, input);
  }

  async submitRequest(): Promise<void> {
    if (!this.wyatt || !this.context) throw new Error('Given steps must establish a procurement requester first');
    this.result = await this.wyatt.modules.procurement.submitBusinessNeedRequest(this.context, this.request);
  }
  async recordUnauthorizedCommitment(): Promise<void> {
    if (!this.wyatt || !this.context) throw new Error('Given steps must establish a procurement requester first');
    this.result = await this.wyatt.modules.procurement.submitBusinessNeedRequest(this.context, {
      ...this.request,
      requestedDeliveryDate: '2026-01-12',
      purpose: 'The order was promised to a supplier before approval',
      priorCommitmentMadeWithoutApproval: true,
    });
  }

  async submitWithoutDeliveryLocation(): Promise<void> {
    if (!this.wyatt || !this.context) throw new Error('Given steps must establish a procurement requester first');
    this.result = await this.wyatt.modules.procurement.submitBusinessNeedRequest(this.context, {
      item: 'safety glasses',
      quantity: 12,
      requestedDeliveryDate: '2026-01-15',
      purpose: 'Replace damaged protective equipment',
    });
  }


  async proposeSupplier(): Promise<void> {
    if (!this.wyatt || !this.context) throw new Error('Given steps must establish a procurement buyer first');
    this.supplierProposalResult = await this.wyatt.modules.procurement.proposeSupplier(
      this.context,
      this.supplierProposal,
    );
  }

  get recordedSupplierProposal(): Result<unknown> | undefined {
    return this.supplierProposalResult;
  }

  get recordedRequest(): Result<unknown> | undefined {
    return this.result;
  }

  async close(): Promise<void> {
    const ownerDatabase = this.ownerDatabase;
    const database = this.database;
    try {
      if (ownerDatabase && this.context && this.created) {
        await ownerDatabase.pool.query('DELETE FROM organization.workspaces WHERE organization_id=$1', [this.context.organizationId]);
      }
    } finally {
      await Promise.all([ownerDatabase?.close(), database?.close()]);
    }
  }
}
