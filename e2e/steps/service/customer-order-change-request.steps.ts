import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { CustomerOrderChangeReceipt } from '@wyatt/commerce';
import type { ExecutionContext } from '@wyatt/kernel';
import type { CommerceScenario } from '../../support/commerce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const scenarios = new WeakMap<CommerceScenario, Awaited<ReturnType<CommerceScenario['prepareAccounts']>> & {
  orderReference: string;
  requestReference: string;
  requester: ExecutionContext;
  customerReceipt?: CustomerOrderChangeReceipt;
}>();
const deliveryDate = '2026-01-27';
const requestedDeliveryDate = '2026-01-29';
const product = 'Installation kit';
const accepted = { ok: true, value: true };
const missing = { ok: false, error: { code: 'not_found' } };
const forbidden = { ok: false, error: { code: 'forbidden' } };

function requestFor(scenario: CommerceScenario) {
  const change = scenarios.get(scenario);
  if (!change) throw new Error('Expected a confirmed order for the change request');
  return change;
}

async function prepareOrderChange({ commerceScenario }: { commerceScenario: CommerceScenario }) {
  const actors = await commerceScenario.prepareAccounts();
  const { commerce, publisher, sales, customer } = actors;
  const orderReference = randomUUID();
  const requestReference = randomUUID();
  const offerId = randomUUID();
  expect(await commerce.publishOrderOffer(publisher, {
    offerId, product, deliveryDate, availableQuantity: 2, unitPriceMinor: 12_500, currency: 'USD',
  })).toEqual(accepted);
  expect(await commerce.confirmCustomerOrder(sales, {
    offerId, orderReference, customerPrincipalId: customer.principal.id, quantity: 2,
  })).toMatchObject({ ok: true, value: { status: 'confirmed' } });

  const requester = {
    ...customer, principal: { ...customer.principal, permissions: ['commerce.order.change.request'] },
  };
  scenarios.set(commerceScenario, { ...actors, requester, orderReference, requestReference });
}

Given('a customer has an accepted order that has not yet been fulfilled', prepareOrderChange);
Given('a customer has an order that is awaiting fulfillment', prepareOrderChange);

When('the customer requests a change to quantity or delivery timing', async ({ commerceScenario }) => {
  const { commerce, customer, requester, orderReference, requestReference } = requestFor(commerceScenario);
  const input = { orderReference, requestReference, requestedQuantity: 3, requestedDeliveryDate };
  const otherCustomer = {
    ...requester, principal: { ...requester.principal, id: randomUUID() as ExecutionContext['principal']['id'] },
  };
  expect(await commerce.requestCustomerOrderChange(customer, input)).toEqual(forbidden);
  expect(await commerce.requestCustomerOrderChange(otherCustomer, input)).toEqual(missing);
  expect(await commerce.requestCustomerOrderChange({
    ...requester, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, input)).toEqual(missing);
  expect(await commerce.requestCustomerOrderChange(requester, { orderReference, requestReference }))
    .toEqual({ ok: false, error: { code: 'invalid_input' } });
  const receipts = await Promise.all([
    commerce.requestCustomerOrderChange(requester, input),
    commerce.requestCustomerOrderChange(requester, input),
  ]);
  expect(receipts).toEqual([
    { ok: true, value: { requestReference, orderReference, status: 'pending_review' } },
    { ok: true, value: { requestReference, orderReference, status: 'pending_review' } },
  ]);
  expect(await commerce.requestCustomerOrderChange(requester, { ...input, requestedQuantity: 4 }))
    .toEqual({ ok: false, error: { code: 'conflict' } });
  for (const change of [{ requestedQuantity: 1 }, { requestedDeliveryDate }]) {
    const singleChangeReference = randomUUID();
    expect(await commerce.requestCustomerOrderChange(requester, {
      ...change, orderReference, requestReference: singleChangeReference,
    })).toEqual({
      ok: true, value: { orderReference, requestReference: singleChangeReference, status: 'pending_review' },
    });
  }
});

Then('the customer receives the change request status', async ({ commerceScenario }) => {
  const { commerce, requester, customer, orderReference, requestReference } = requestFor(commerceScenario);
  expect(await commerce.requestCustomerOrderChange(requester, {
    orderReference, requestReference, requestedQuantity: 3, requestedDeliveryDate,
  })).toEqual({ ok: true, value: { orderReference, requestReference, status: 'pending_review' } });
  expect(await commerce.getConfirmedCustomerOrder(customer, { orderReference })).toEqual({
    ok: true, value: {
      orderReference, product, quantity: 2, unitPriceMinor: 12_500, currency: 'USD', deliveryDate, status: 'confirmed',
    },
  });
});

Then('the order owner can review the request against accepted terms, including fulfillment state', async ({ commerceScenario }) => {
  const { commerce, sales, requester, fulfillment, orderReference, requestReference } = requestFor(commerceScenario);
  const owner = { ...sales, principal: { ...sales.principal, permissions: ['commerce.order.change.review'] } };
  const otherReviewer = { ...owner, principal: { ...owner.principal, id: fulfillment.principal.id } };
  const reviewTime = new Date('2026-01-21T00:00:00Z');
  expect(await commerce.getCustomerOrderChangeForReview(requester, { requestReference })).toEqual(forbidden);
  expect(await commerce.getCustomerOrderChangeForReview(otherReviewer, { requestReference })).toEqual(missing);
  expect(await commerce.startOrderFulfillment({
    ...fulfillment, now: reviewTime,
    principal: { ...fulfillment.principal, permissions: ['commerce.order.fulfillment.start'] },
  }, { orderReference })).toEqual(accepted);
  expect(await commerce.getCustomerOrderChangeForReview({ ...owner, now: reviewTime }, { requestReference })).toEqual({
    ok: true, value: {
      requestReference, orderReference, requestedQuantity: 3, requestedDeliveryDate,
      status: 'pending_review', requestedAt: requester.now,
      acceptedOrder: {
        orderReference, product, quantity: 2, unitPriceMinor: 12_500, currency: 'USD', deliveryDate, status: 'fulfillment_started',
      },
    },
  });
});

When('the customer requests a change to the order', async ({ commerceScenario }) => {
  const change = requestFor(commerceScenario);
  const { commerce, requester, orderReference, requestReference } = change;
  const result = await commerce.requestCustomerOrderChange(requester, { orderReference, requestReference, requestedDeliveryDate });
  if (!result.ok) throw new Error(`Expected the customer change request to be recorded, received ${result.error.code}`);
  change.customerReceipt = result.value;
});

Then('the customer receives confirmation that the request is pending review', async ({ commerceScenario }) => {
  const { customerReceipt, orderReference, requestReference } = requestFor(commerceScenario);
  expect(customerReceipt).toEqual({ orderReference, requestReference, status: 'pending_review' });
});

Then('the original order remains distinguishable from any approved change', async ({ commerceScenario }) => {
  const { commerce, sales, customer, orderReference, requestReference } = requestFor(commerceScenario);
  const owner = { ...sales, principal: { ...sales.principal, permissions: ['commerce.order.change.review'] } };
  const acceptedOrder = {
    orderReference, product, quantity: 2, unitPriceMinor: 12_500, currency: 'USD', deliveryDate, status: 'confirmed',
  };
  expect(await commerce.getConfirmedCustomerOrder(customer, { orderReference })).toEqual({ ok: true, value: acceptedOrder });
  expect(await commerce.getCustomerOrderChangeForReview(owner, { requestReference })).toEqual({
    ok: true, value: {
      orderReference, requestReference, requestedQuantity: null, requestedDeliveryDate, requestedAt: customer.now,
      status: 'pending_review', acceptedOrder,
    },
  });
});
