import { expect } from '@playwright/test';
import { Given, When, Then } from '../../support/fixtures';

Given('a requester needs 12 safety glasses for the North Plant work site', async ({ procurementScenario }) => {
  await procurementScenario.setUpRequester();
});

When('the requester submits the item, quantity, need date, and business reason', async ({ procurementScenario }) => {
  await procurementScenario.submitRequest();
});

Then('the request is recorded for review with the requested delivery date and purpose', async ({ procurementScenario }) => {
  expect(procurementScenario.recordedRequest).toMatchObject({
    ok: true,
    value: {
      ...procurementScenario.request,
      status: 'pending_review',
    },
  });
});

Given('a requester has already promised a supplier an order for 12 safety glasses for the North Plant without approval', async ({ procurementScenario }) => {
  await procurementScenario.setUpRequester();
});

When('the requester records the purchase request with a need date and business reason', async ({ procurementScenario }) => {
  await procurementScenario.recordUnauthorizedCommitment();
});

Then('the request is marked as an unauthorized commitment for review rather than represented as an approved order', async ({ procurementScenario }) => {
  expect(procurementScenario.recordedRequest).toMatchObject({
    ok: true,
    value: {
      status: 'pending_review',
      commitmentStatus: 'unauthorized_commitment',
    },
  });
});

Given('a request for 12 safety glasses has no delivery location', async ({ procurementScenario }) => {
  await procurementScenario.setUpRequester();
});

When('the requester submits the request', async ({ procurementScenario }) => {
  await procurementScenario.submitWithoutDeliveryLocation();
});

Then('the request is returned with the missing delivery location identified', async ({ procurementScenario }) => {
  expect(procurementScenario.recordedRequest).toMatchObject({
    ok: false,
    error: {
      code: 'invalid_input',
      details: { missingFields: ['deliveryLocation'] },
    },
  });
});

Given('a supplier has provided its business identity, including contact details', async ({ procurementScenario }) => {
  await procurementScenario.setUpBuyer();
});

When('the buyer creates a proposed supplier record', async ({ procurementScenario }) => {
  await procurementScenario.proposeSupplier();
});

Then('the supplier is available for qualification review, not represented as approved for purchasing', async ({ procurementScenario }) => {
  expect(procurementScenario.recordedSupplierProposal).toMatchObject({
    ok: true,
    value: {
      ...procurementScenario.supplierProposal,
      status: 'proposed',
    },
  });
});

Given('a request for {int} safety glasses includes a business reason, delivery location, estimated cost', async ({ procurementScenario }, quantity: number) => {
  await procurementScenario.submitCostedPurchaseRequest(quantity);
});

Given("the approver is authorized under the organization's purchasing policy", async ({ procurementScenario }) => {
  procurementScenario.authorizePurchaseApprover();
});

When('the approver approves the request', async ({ procurementScenario }) => {
  await procurementScenario.approveCompletePurchaseRequest();
});

Then('the request is recorded as approved for order preparation', async ({ procurementScenario }) => {
  expect(procurementScenario.rejectedIncompleteApproval).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(procurementScenario.rejectedUnauthorizedApproval).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(procurementScenario.rejectedSelfApproval).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(procurementScenario.purchaseApproval).toMatchObject({
    ok: true,
    value: { status: 'approved', ...procurementScenario.expectedPurchaseApproval },
  });
  expect(procurementScenario.repeatedPurchaseApproval).toEqual({ ok: false, error: { code: 'conflict' } });
  await expect(procurementScenario.readPurchaseRequestApproval()).resolves.toMatchObject({
    status: 'approved',
    ...procurementScenario.expectedPurchaseApproval,
    amountMinor: String(procurementScenario.estimatedCost.amountMinor),
    currency: procurementScenario.estimatedCost.currency,
  });
});

Given('a request for a safety-critical item does not identify the required specification', async ({ procurementScenario }) => {
  await procurementScenario.submitCostedPurchaseRequest(12);
});

When('the approver returns the request for clarification', async ({ procurementScenario }) => {
  await procurementScenario.returnPurchaseRequestForClarification();
});

Then('the request is not approved; the missing specification is visible to the requester', async ({ procurementScenario }) => {
  expect(procurementScenario.purchaseReturn).toMatchObject({
    ok: true,
    value: { status: 'returned', clarificationReason: procurementScenario.missingSpecification },
  });
  expect(procurementScenario.requesterClarification).toEqual(procurementScenario.purchaseReturn);
  expect(procurementScenario.otherRequesterClarification).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(procurementScenario.approvalAfterReturn).toEqual({ ok: false, error: { code: 'conflict' } });
});

Given("a purchase request exceeds the approver's delegated authority", async ({ procurementScenario }) => {
  await procurementScenario.setUpPurchaseOutsideAuthority();
});

When('the approver rejects the request', async ({ procurementScenario }) => {
  await procurementScenario.rejectPurchaseOutsideAuthority();
});

Then('the request remains unapproved; the reason is available to the requester', async ({ procurementScenario }) => {
  expect(procurementScenario.refusedAtLimitRejection).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(procurementScenario.atLimitApproval).toMatchObject({ ok: true, value: { status: 'approved' } });
  expect(procurementScenario.refusedOverLimitApproval).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(procurementScenario.purchaseRejection).toMatchObject({
    ok: true,
    value: { status: 'rejected', reason: 'exceeds_delegated_authority' },
  });
  expect(procurementScenario.requesterRejection).toEqual(procurementScenario.purchaseRejection);
  expect(procurementScenario.outsiderRejection).toEqual({ ok: false, error: { code: 'not_found' } });
});

Given('purchase order PO-{int}; the receipt record shows {int} units at {int} currency units each', async ({ procurementScenario }, orderNumber, quantity, unitPrice) => {
  await procurementScenario.setUpSupplierInvoiceReview(orderNumber, quantity, unitPrice);
});

Given('the supplier invoice shows {int} units at {int} currency units each', async ({ procurementScenario }, quantity, unitPrice) => {
  procurementScenario.recordSupplierInvoiceLine(quantity, unitPrice);
});

When('the buyer reviews the invoice against the order, the receipt', async ({ procurementScenario }) => {
  expect(await procurementScenario.reviewSupplierInvoice(false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await procurementScenario.reviewSupplierInvoice()).toMatchObject({ ok: true });
});

Then('the review shows mismatches in quantity, unit price; payment approval is not implied.', async ({ procurementScenario }) => {
  const review = await procurementScenario.readSupplierInvoiceReview();
  expect(review).toEqual(procurementScenario.supplierInvoiceReview);
  expect(review).toMatchObject({
    ok: true,
    value: {
      purchaseOrderReference: 'PO-104',
      currency: 'USD',
      status: 'requires_review',
      paymentApproved: false,
      mismatches: [
        { source: 'order', field: 'unitPriceMinor', expected: 1000, invoiced: 1200 },
        { source: 'receipt', field: 'quantity', expected: 8, invoiced: 10 },
        { source: 'receipt', field: 'unitPriceMinor', expected: 1000, invoiced: 1200 },
      ],
    },
  });
});

Given('purchase order PO-{int} specifies {int} safety glasses', async ({ procurementScenario }, orderNumber, quantity) => {
  await procurementScenario.setUpReceivingOrder(orderNumber, quantity);
  expect(await procurementScenario.readReceivingOrder()).toMatchObject({
    ok: true,
    value: { orderedQuantity: quantity, outstandingQuantity: quantity, receivedStockQuantity: '0', receipts: [] },
  });
});

When('the receiver records delivery of all {int} glasses in acceptable condition', async ({ procurementScenario }, quantity) => {
  expect(await procurementScenario.receiveGoods(quantity, procurementScenario.receiptReference, false)).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  const attempts = await Promise.all([
    procurementScenario.receiveGoods(quantity),
    procurementScenario.receiveGoods(quantity, 'CONCURRENT-DELIVERY'),
  ]);
  expect(attempts.filter(result => result.ok)).toHaveLength(1);
  expect(attempts).toContainEqual({ ok: false, error: { code: 'conflict' } });
  const winner = attempts.find(result => result.ok);
  if (!winner?.ok) throw new Error('Expected one accepted receipt');
  expect(await procurementScenario.receiveGoods(quantity, winner.value.receiptReference)).toEqual({
    ok: false, error: { code: 'conflict' },
  });
});

Then('the receipt is linked to PO-{int}; recorded stock quantity increases by {int}', async ({ procurementScenario }, orderNumber, quantity) => {
  expect(await procurementScenario.readReceivingOrder()).toMatchObject({
    ok: true,
    value: {
      orderReference: `PO-${orderNumber}`,
      orderedQuantity: quantity,
      outstandingQuantity: 0,
      receivedStockQuantity: String(quantity),
      receipts: [{ orderReference: `PO-${orderNumber}`, acceptedQuantity: quantity, receivedAt: expect.any(Date) }],
    },
  });
});

When('the receiver records that only {int} glasses arrived', async ({ procurementScenario }, quantity) => {
  expect(await procurementScenario.receiveGoods(quantity)).toMatchObject({
    ok: true,
    value: { acceptedQuantity: quantity, receiptReference: procurementScenario.receiptReference },
  });
  expect(await procurementScenario.receiveGoods(1)).toEqual({ ok: false, error: { code: 'conflict' } });
});

Then('the receipt records {int} accepted units; {int} units remain outstanding against PO-{int}', async ({ procurementScenario }, quantity, outstanding, orderNumber) => {
  expect(await procurementScenario.receiveGoods(outstanding + 1, 'EXCESS-DELIVERY')).toEqual({
    ok: false, error: { code: 'conflict' },
  });
  expect(await procurementScenario.readReceivingOrder()).toEqual({
    ok: true,
    value: {
      orderReference: `PO-${orderNumber}`,
      itemReference: 'SAFETY-GLASSES',
      orderedQuantity: quantity + outstanding,
      outstandingQuantity: outstanding,
      receivedStockQuantity: String(quantity),
      receipts: [{
        orderReference: `PO-${orderNumber}`, acceptedQuantity: quantity,
        receiptReference: procurementScenario.receiptReference, receivedAt: expect.any(Date),
      }],
    },
  });
});

Given('{int} safety glasses arrive; {int} are visibly damaged', async ({ procurementScenario }, delivered, damaged) => {
  await procurementScenario.setUpDamagedDelivery(delivered, damaged);
});

When('the receiver records the delivery condition', async ({ procurementScenario }) => {
  expect(await procurementScenario.receiveGoods(1, 'INVALID-DAMAGE', true, -1)).toEqual({
    ok: false, error: { code: 'invalid_input' },
  });
  expect(await procurementScenario.receiveDamagedDelivery()).toMatchObject({ ok: true });
  expect(await procurementScenario.receiveDamagedDelivery()).toEqual({ ok: false, error: { code: 'conflict' } });
});

Then('{int} accepted units, {int} disputed units are recorded separately for follow-up', async ({ procurementScenario }, accepted, disputed) => {
  expect(await procurementScenario.readReceivingOrder()).toEqual({
    ok: true,
    value: {
      orderReference: 'PO-104',
      itemReference: 'SAFETY-GLASSES',
      orderedQuantity: accepted + disputed,
      outstandingQuantity: disputed,
      receivedStockQuantity: String(accepted),
      receipts: [{
        orderReference: 'PO-104',
        receiptReference: procurementScenario.receiptReference,
        acceptedQuantity: accepted,
        disputedQuantity: disputed,
        receivedAt: expect.any(Date),
      }],
    },
  });
});

Given('the count shows {int} units while the recorded stock balance is {int}', async ({ procurementScenario }, counted, recorded) => {
  await procurementScenario.setUpStockCount(counted, recorded);
  expect(await procurementScenario.readReceivingOrder()).toMatchObject({
    ok: true, value: { receivedStockQuantity: String(recorded) },
  });
  expect(await procurementScenario.reportStockCount(true, recorded, 'MATCHING-COUNT')).toEqual({
    ok: false, error: { code: 'conflict' },
  });
});

When('the receiver submits the count discrepancy', async ({ procurementScenario }) => {
  expect(await procurementScenario.reportStockCount(false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await procurementScenario.reportStockCount()).toEqual({ ok: true, value: true });
  expect(await procurementScenario.reportStockCount(true, 40)).toEqual({ ok: false, error: { code: 'conflict' } });
});

Then('the difference of {int} units is available for investigation; no cause is assumed', async ({ procurementScenario }, difference) => {
  expect(await procurementScenario.readStockCountDiscrepancy()).toEqual({
    ok: true,
    value: {
      countReference: procurementScenario.stockCountReference,
      orderReference: 'PO-104',
      itemReference: 'SAFETY-GLASSES',
      countedQuantity: 41,
      recordedStockQuantity: '45',
      difference: String(difference),
      status: 'pending_investigation',
      reportedAt: expect.any(Date),
    },
  });
  expect(await procurementScenario.readReceivingOrder()).toMatchObject({
    ok: true, value: { receivedStockQuantity: '45' },
  });
});

Given('a delivery truck is at a dock; the trailer can move while staff unload', async ({ procurementScenario }) => {
  await procurementScenario.setUpReceivingOrder(104, 12);
});

When('the receiver identifies the unsafe condition before unloading', async ({ procurementScenario }) => {
  expect(await procurementScenario.placeUnloadingHold()).toEqual({ ok: true, value: true });
});

Then('unloading does not proceed until the hazard is controlled under the site safety procedure', async ({ procurementScenario }) => {
  expect(await procurementScenario.readUnloadingHold()).toEqual({
    ok: true,
    value: { ...procurementScenario.unloadingHold, reportedAt: expect.any(Date) },
  });
  expect(await procurementScenario.clearUnloadingHold(false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await procurementScenario.clearUnloadingHold(true, ' ')).toEqual({ ok: false, error: { code: 'invalid_input' } });
  expect(await procurementScenario.receiveGoods(12)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await procurementScenario.readReceivingOrder()).toMatchObject({
    ok: true, value: { receipts: [], receivedStockQuantity: '0' },
  });
  expect(await procurementScenario.clearUnloadingHold(true)).toEqual({ ok: true, value: true });
  expect(await procurementScenario.clearUnloadingHold(true, 'REPLACEMENT-CLEARANCE')).toEqual({
    ok: false, error: { code: 'conflict' },
  });
  expect(await procurementScenario.readUnloadingHold()).toMatchObject({
    ok: true,
    value: {
      ...procurementScenario.unloadingHold,
      clearance: { clearanceReference: procurementScenario.unloadingClearanceReference, clearedAt: expect.any(Date) },
    },
  });
  expect(await procurementScenario.receiveGoods(12)).toMatchObject({ ok: true, value: { acceptedQuantity: 12 } });
});

Given('two suppliers have responded to a request for quotation for the same stated requirement', async ({ procurementScenario }) => {
  await procurementScenario.setUpRequester('procurement.supplier_evaluation.record');
});

When('the buyer records the evaluation against the published criteria', async ({ procurementScenario }) => {
  const evaluation = procurementScenario.supplierEvaluation;
  expect(await procurementScenario.recordSupplierEvaluation(evaluation, false)).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  const [first, ...otherResponses] = evaluation.responses;
  if (!first) throw new Error('Expected a supplier response to evaluate');
  expect(await procurementScenario.recordSupplierEvaluation({
    ...evaluation, responses: [{ ...first, assessments: first.assessments.slice(0, 1) }, ...otherResponses],
  })).toEqual({ ok: false, error: { code: 'invalid_input' } });
  expect(await procurementScenario.recordSupplierEvaluation({
    ...evaluation, recommendation: { ...evaluation.recommendation, supplierReference: 'SUP-NOT-EVALUATED' },
  })).toEqual({ ok: false, error: { code: 'invalid_input' } });
  expect(await procurementScenario.recordSupplierEvaluation()).toEqual({ ok: true, value: true });
  expect(await procurementScenario.recordSupplierEvaluation({
    ...evaluation, recommendation: { ...evaluation.recommendation, reason: 'Replacement recommendation' },
  })).toEqual({ ok: false, error: { code: 'conflict' } });
});

Then('the evaluation shows each response, its evidence; the resulting recommendation', async ({ procurementScenario }) => {
  expect(await procurementScenario.readSupplierEvaluation()).toEqual({
    ok: true,
    value: { ...procurementScenario.supplierEvaluation, recordedAt: expect.any(Date) },
  });
});

Given('a supplier review identifies a credible labor-risk allegation in its supply chain', async ({ procurementScenario }) => {
  await procurementScenario.setUpSupplierRiskFinding();
});

When('the buyer records the finding for due-diligence review', async ({ procurementScenario }) => {
  expect(await procurementScenario.escalateSupplierRisk(false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await procurementScenario.escalateSupplierRisk(true, [])).toEqual({ ok: false, error: { code: 'invalid_input' } });
  expect(await procurementScenario.escalateSupplierRisk()).toEqual({ ok: true, value: true });
  expect(await procurementScenario.escalateSupplierRisk(true, ['REPLACEMENT-REPORT'])).toEqual({
    ok: false, error: { code: 'conflict' },
  });
});

Then('the finding, supporting evidence, the planned assessment or response are visible to the responsible reviewer', async ({ procurementScenario }) => {
  expect(await procurementScenario.readSupplierRiskFinding(false)).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await procurementScenario.readSupplierRiskFinding(true)).toEqual({
    ok: true,
    value: { ...procurementScenario.supplierRiskFinding, status: 'pending_due_diligence', recordedAt: expect.any(Date) },
  });
});

Given('a supplier has missed an agreed delivery date; the goods are needed for operations', async ({ procurementScenario }) => {
  await procurementScenario.setUpSupplierDeliveryFailure();
});

When('the buyer records the supplier failure', async ({ procurementScenario }) => {
  expect(await procurementScenario.recordSupplierDeliveryFailure(false)).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  expect(await procurementScenario.recordSupplierDeliveryFailure(true, { agreedDeliveryDate: '2026-01-01' })).toEqual({
    ok: false, error: { code: 'invalid_input' },
  });
  expect(await procurementScenario.recordSupplierDeliveryFailure(true, { orderReference: 'UNKNOWN-ORDER' })).toEqual({
    ok: false, error: { code: 'conflict' },
  });
  expect(await procurementScenario.recordSupplierDeliveryFailure()).toEqual({ ok: true, value: true });
  expect(await procurementScenario.recordSupplierDeliveryFailure(true, { supplierResponse: 'Replacement response' })).toEqual({
    ok: false, error: { code: 'conflict' },
  });
});

Then('the affected order, operational impact, supplier response, the unresolved recovery decision are visible', async ({ procurementScenario }) => {
  expect(await procurementScenario.readSupplierDeliveryFailure()).toEqual({
    ok: true,
    value: { ...procurementScenario.supplierDeliveryFailure, recoveryDecision: 'unresolved', recordedAt: expect.any(Date) },
  });
});

Given("a supplier's required insurance evidence has expired", async ({ procurementScenario }) => {
  await procurementScenario.setUpSupplierEvidence();
});

When('the buyer reviews the supplier record', async ({ procurementScenario }) => {
  expect(await procurementScenario.reviewSupplierEvidence(false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  await procurementScenario.reviewSupplierEvidence();
});

Then('the record identifies expired evidence; purchasing restriction decision remains unresolved until policy is known', async ({ procurementScenario }) => {
  expect(procurementScenario.supplierEvidenceReview).toEqual({
    ok: true,
    value: {
      supplierId: procurementScenario.supplierEvidenceId,
      reviewedOn: '2026-01-01',
      evidence: [
        { ...procurementScenario.expiredInsurance, status: 'expired' },
        { ...procurementScenario.currentInsurance, status: 'current' },
      ],
      purchasingRestrictionDecision: 'unresolved',
    },
  });
});

Given('the supplier receives purchase order PO-{int} for {int} safety glasses', async ({ procurementScenario }, orderNumber, quantity) => {
  await procurementScenario.setUpSupplierOrder(orderNumber, quantity);
  expect(await procurementScenario.readSupplierOrder(false, false)).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await procurementScenario.readSupplierOrder(false)).toEqual({
    ok: true,
    value: { orderReference: `PO-${orderNumber}`, itemReference: 'SAFETY-GLASSES', orderedQuantity: quantity },
  });
});

When('the supplier confirms the order with a delivery date', async ({ procurementScenario }) => {
  expect(await procurementScenario.confirmSupplierOrder(false)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await procurementScenario.confirmSupplierOrder(true, '2025-12-31')).toEqual({
    ok: false, error: { code: 'invalid_input' },
  });
  expect(await procurementScenario.confirmSupplierOrder(true)).toEqual({ ok: true, value: true });
  expect(await procurementScenario.confirmSupplierOrder(true, '2026-01-11')).toEqual({
    ok: false, error: { code: 'conflict' },
  });
});

Then("the buyer can see the supplier's confirmation with the stated delivery date", async ({ procurementScenario }) => {
  expect(await procurementScenario.readSupplierOrder(true)).toMatchObject({
    ok: true,
    value: {
      orderReference: 'PO-104',
      confirmation: { deliveryDate: procurementScenario.supplierOrderDeliveryDate, confirmedAt: expect.any(Date) },
    },
  });
});

Given('the supplier expects order PO-{int} to arrive after its agreed delivery date', async ({ procurementScenario }, orderNumber) => {
  await procurementScenario.setUpSupplierOrder(orderNumber, 12);
  expect(await procurementScenario.reportSupplierDeliveryDelay(true)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await procurementScenario.confirmSupplierOrder(true)).toEqual({ ok: true, value: true });
});

When('the supplier reports the delay with a revised date', async ({ procurementScenario }) => {
  expect(await procurementScenario.reportSupplierDeliveryDelay(false)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await procurementScenario.reportSupplierDeliveryDelay(true, procurementScenario.supplierOrderDeliveryDate)).toEqual({
    ok: false, error: { code: 'conflict' },
  });
  expect(await procurementScenario.reportSupplierDeliveryDelay(true)).toEqual({ ok: true, value: true });
  expect(await procurementScenario.reportSupplierDeliveryDelay(true)).toEqual({ ok: false, error: { code: 'conflict' } });
});

Then('the buyer can see the delay, revised date against PO-{int}', async ({ procurementScenario }, orderNumber) => {
  expect(await procurementScenario.readSupplierOrder(true)).toEqual({
    ok: true,
    value: {
      orderReference: `PO-${orderNumber}`,
      itemReference: 'SAFETY-GLASSES',
      orderedQuantity: 12,
      confirmation: { deliveryDate: procurementScenario.supplierOrderDeliveryDate, confirmedAt: expect.any(Date) },
      deliveryDelays: [{ revisedDeliveryDate: procurementScenario.revisedSupplierDeliveryDate, reportedAt: expect.any(Date) }],
    },
  });
});

Given('the supplier delivered {int} of the {int} units on PO-{int}', async ({ procurementScenario }, delivered, ordered, orderNumber) => {
  await procurementScenario.setUpDeliveredGoodsInvoice(orderNumber, ordered, delivered);
});

When('the supplier submits an invoice for the {int} delivered units', async ({ procurementScenario }, invoiced) => {
  expect(await procurementScenario.submitDeliveredGoodsInvoice(invoiced, 'UNASSIGNED-INVOICE', false)).toEqual({
    ok: false, error: { code: 'conflict' },
  });
  expect(await procurementScenario.submitDeliveredGoodsInvoice(invoiced + 1, 'EXCESS-INVOICE')).toEqual({
    ok: false, error: { code: 'conflict' },
  });
  const attempts = await Promise.all([
    procurementScenario.submitDeliveredGoodsInvoice(invoiced),
    procurementScenario.submitDeliveredGoodsInvoice(invoiced, 'CONCURRENT-INVOICE'),
  ]);
  expect(attempts.filter(result => result.ok)).toHaveLength(1);
  expect(attempts).toContainEqual({ ok: false, error: { code: 'conflict' } });
});

Then('the invoice is available for review against the order, recorded receipt', async ({ procurementScenario }) => {
  expect(await procurementScenario.readDeliveredGoodsInvoice(false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await procurementScenario.readDeliveredGoodsInvoice()).toEqual({
    ok: true,
    value: {
      id: expect.any(String),
      orderReference: 'PO-104',
      receiptReference: procurementScenario.receiptReference,
      invoiceReference: procurementScenario.deliveredInvoiceReference,
      orderedQuantity: 12,
      acceptedReceiptQuantity: 8,
      invoicedQuantity: 8,
      amountMinor: 8000,
      currency: 'USD',
      status: 'pending_review',
      submittedAt: expect.any(Date),
    },
  });
});
