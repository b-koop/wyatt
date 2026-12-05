import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { CommerceScenario } from '../../support/commerce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const orders = new WeakMap<CommerceScenario, Awaited<ReturnType<CommerceScenario['prepareAccounts']>> & {
  orderReference: string;
}>();
const deliveryDate = '2026-01-27';
const proposedDeliveryDate = '2026-01-30';
const reason = 'Installation crew is unavailable on the agreed date';
const accepted = { ok: true, value: true };
const missing = { ok: false, error: { code: 'not_found' } };
const forbidden = { ok: false, error: { code: 'forbidden' } };

function orderFor(scenario: CommerceScenario) {
  const order = orders.get(scenario);
  if (!order) throw new Error('Expected a confirmed customer order');
  return order;
}

function orderOwner(sales: ExecutionContext): ExecutionContext {
  return { ...sales, principal: { ...sales.principal, permissions: ['commerce.order.capacity.review'] } };
}

Given('a confirmed order cannot be fulfilled with available supply or capacity', async ({ commerceScenario }) => {
  const actors = await commerceScenario.prepareAccounts();
  const { commerce, publisher, sales, customer } = actors;
  const offerId = randomUUID();
  const orderReference = randomUUID();
  expect(await commerce.publishOrderOffer(publisher, {
    offerId, product: 'Installation kit', deliveryDate, availableQuantity: 2, unitPriceMinor: 12_500, currency: 'USD',
  })).toEqual(accepted);
  expect(await commerce.confirmCustomerOrder(sales, {
    offerId, orderReference, customerPrincipalId: customer.principal.id, quantity: 2,
  })).toMatchObject({ ok: true, value: { status: 'confirmed', deliveryDate } });
  expect(await commerce.getOrderCapacityReview(orderOwner(sales), { orderReference })).toEqual(missing);
  orders.set(commerceScenario, { ...actors, orderReference });
});

When('the delivery team records the constraint', async ({ commerceScenario }) => {
  const { commerce, fulfillment, customer, orderReference } = orderFor(commerceScenario);
  const delivery = {
    ...fulfillment,
    principal: { ...fulfillment.principal, permissions: ['commerce.order.capacity.report'] },
  };
  const input = { orderReference, reason, proposedDeliveryDate };
  expect(await commerce.reportOrderCapacityConstraint(customer, input)).toEqual(forbidden);
  expect(await commerce.reportOrderCapacityConstraint(delivery, { ...input, proposedDeliveryDate: '2026-02-30' }))
    .toEqual({ ok: false, error: { code: 'invalid_input' } });
  expect(await commerce.reportOrderCapacityConstraint(delivery, { ...input, orderReference: randomUUID() })).toEqual(missing);
  expect(await commerce.reportOrderCapacityConstraint({
    ...delivery, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, input)).toEqual(missing);
  expect(await Promise.all([
    commerce.reportOrderCapacityConstraint(delivery, input),
    commerce.reportOrderCapacityConstraint(delivery, input),
  ])).toEqual([accepted, accepted]);
  expect(await commerce.reportOrderCapacityConstraint(delivery, { ...input, proposedDeliveryDate: '2026-02-03' }))
    .toEqual({ ok: false, error: { code: 'conflict' } });
});

Then('the order is flagged for customer review by the order owner', async ({ commerceScenario }) => {
  const { commerce, sales, customer, fulfillment, orderReference } = orderFor(commerceScenario);
  const owner = orderOwner(sales);
  const unrelatedReviewer = { ...owner, principal: { ...owner.principal, id: fulfillment.principal.id } };
  expect(await commerce.getOrderCapacityReview(unrelatedReviewer, { orderReference })).toEqual(missing);
  expect(await commerce.getOrderCapacityReview({
    ...owner, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, { orderReference })).toEqual(missing);
  expect(await commerce.getOrderCapacityReview(customer, { orderReference })).toEqual(forbidden);
  expect(await commerce.getOrderCapacityReview(owner, { orderReference })).toEqual({
    ok: true, value: {
      orderReference, reason, proposedDeliveryDate, agreedDeliveryDate: deliveryDate,
      status: 'pending_customer_review', reportedAt: fulfillment.now,
    },
  });
});

Then('no replacement delivery date is represented as agreed until confirmed', async ({ commerceScenario }) => {
  const { commerce, customer, fulfillment, orderReference } = orderFor(commerceScenario);
  expect(await commerce.getConfirmedCustomerOrder(customer, { orderReference })).toEqual({
    ok: true, value: {
      orderReference, product: 'Installation kit', quantity: 2, unitPriceMinor: 12_500, currency: 'USD', deliveryDate,
      status: 'confirmed',
    },
  });
  expect(await commerce.getOrderForFulfillment(fulfillment, { orderReference })).toEqual({
    ok: true, value: { orderReference, product: 'Installation kit', quantity: 2, deliveryDate, status: 'confirmed' },
  });
});
