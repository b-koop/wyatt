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
