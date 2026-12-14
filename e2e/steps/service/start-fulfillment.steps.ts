import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { CommerceScenario } from '../../support/commerce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const orders = new WeakMap<CommerceScenario, Awaited<ReturnType<CommerceScenario['prepareAccounts']>> & {
  orderReference: string;
  startedAt: Date;
}>();
const product = 'Installation kit';
const deliveryDate = '2026-01-27';
const missing = { ok: false, error: { code: 'not_found' } };
const forbidden = { ok: false, error: { code: 'forbidden' } };
const accepted = { ok: true, value: true };

function orderFor(scenario: CommerceScenario) {
  const order = orders.get(scenario);
  if (!order) throw new Error('Expected a confirmed customer order');
  return order;
}

Given('an order has been accepted with confirmed requirements plus a delivery commitment', async ({ commerceScenario }) => {
  const actors = await commerceScenario.prepareAccounts();
  const { commerce, publisher, sales, customer, fulfillment } = actors;
  const offerId = randomUUID();
  const orderReference = randomUUID();
  const startedAt = new Date('2026-01-21T00:00:00Z');

  expect(await commerce.publishOrderOffer(publisher, {
    offerId, product, availableQuantity: 2, unitPriceMinor: 12_500, currency: 'USD', deliveryDate,
  })).toEqual(accepted);
  expect(await commerce.confirmCustomerOrder(sales, {
    offerId, orderReference, customerPrincipalId: customer.principal.id, quantity: 2,
  })).toMatchObject({ ok: true, value: { status: 'confirmed' } });
  expect(await commerce.getOrderForFulfillment(fulfillment, { orderReference })).toEqual({
    ok: true, value: { orderReference, product, quantity: 2, deliveryDate, status: 'confirmed' },
  });
  orders.set(commerceScenario, { ...actors, orderReference, startedAt });
});

When('the delivery team begins fulfillment', async ({ commerceScenario }) => {
  const { commerce, fulfillment, customer, orderReference, startedAt } = orderFor(commerceScenario);
  const input = { orderReference };
  const delivery = {
    ...fulfillment,
    now: startedAt,
    principal: { ...fulfillment.principal, permissions: ['commerce.order.fulfillment.start'] },
  };
  expect(await commerce.startOrderFulfillment(customer, input)).toEqual(forbidden);
  expect(await commerce.startOrderFulfillment(fulfillment, input)).toEqual(forbidden);
  expect(await commerce.startOrderFulfillment(delivery, { orderReference: randomUUID() })).toEqual(missing);
  expect(await commerce.startOrderFulfillment({
    ...delivery, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, input)).toEqual(missing);
  expect(await commerce.startOrderFulfillment({ ...delivery, now: new Date('2026-01-19') }, input)).toEqual(missing);
  const attempts = await Promise.all([
    commerce.startOrderFulfillment(delivery, input),
    commerce.startOrderFulfillment(delivery, input),
  ]);
  expect(attempts).toEqual([accepted, accepted]);
  expect(await commerce.startOrderFulfillment({ ...delivery, now: new Date('2026-01-22') }, input)).toEqual(accepted);
});

Then('the fulfillment team can see the committed requirements, including the due date', async ({ commerceScenario }) => {
  const { commerce, fulfillment, orderReference, startedAt } = orderFor(commerceScenario);
  expect(await commerce.getOrderForFulfillment({ ...fulfillment, now: startedAt }, { orderReference })).toEqual({
    ok: true, value: { orderReference, product, quantity: 2, deliveryDate, status: 'fulfillment_started' },
  });
});

Then('the order status reflects that fulfillment has started', async ({ commerceScenario }) => {
  const { commerce, customer, orderReference, startedAt } = orderFor(commerceScenario);
  expect(await commerce.getConfirmedCustomerOrder(customer, { orderReference })).toMatchObject({
    ok: true, value: { status: 'confirmed' },
  });
  expect(await commerce.getConfirmedCustomerOrder({ ...customer, now: startedAt }, { orderReference })).toEqual({
    ok: true, value: {
      orderReference, product, quantity: 2, unitPriceMinor: 12_500, currency: 'USD', deliveryDate,
      status: 'fulfillment_started',
    },
  });
});
