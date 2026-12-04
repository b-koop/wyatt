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
