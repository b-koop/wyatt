import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { CustomerOrder } from '@wyatt/commerce';
import type { ExecutionContext } from '@wyatt/kernel';
import type { CommerceScenario } from '../../support/commerce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const orders = new WeakMap<CommerceScenario, Awaited<ReturnType<CommerceScenario['prepareAccounts']>> & {
  orderReference: string;
  order?: CustomerOrder;
}>();
const product = 'Installation kit';
const deliveryDate = '2026-01-27';
const startedAt = new Date('2026-01-21T00:00:00Z');
const accepted = { ok: true, value: true };
const missing = { ok: false, error: { code: 'not_found' } };

function orderFor(scenario: CommerceScenario) {
  const order = orders.get(scenario);
  if (!order) throw new Error('Expected a confirmed order and its reference');
  return order;
}

Given('a customer has an order reference', async ({ commerceScenario }) => {
  const actors = await commerceScenario.prepareAccounts();
  const { commerce, publisher, sales, fulfillment, customer } = actors;
  const offerId = randomUUID();
  expect(await commerce.publishOrderOffer(publisher, {
    offerId, product, availableQuantity: 2, unitPriceMinor: 12_500, currency: 'USD', deliveryDate,
  })).toEqual(accepted);
  const confirmation = await commerce.confirmCustomerOrder(sales, {
    offerId, orderReference: randomUUID(), customerPrincipalId: customer.principal.id, quantity: 2,
  });
  if (!confirmation.ok) throw new Error(`Expected a confirmation receipt, received ${confirmation.error.code}`);

  const { orderReference } = confirmation.value;
  const delivery = {
    ...fulfillment, now: startedAt,
    principal: { ...fulfillment.principal, permissions: ['commerce.order.fulfillment.start'] },
  };
  expect(await commerce.startOrderFulfillment(delivery, { orderReference })).toEqual(accepted);
  orders.set(commerceScenario, { ...actors, orderReference });
});

When('the customer asks for the current order status', async ({ commerceScenario }) => {
  const scenario = orderFor(commerceScenario);
  const { commerce, customer, orderReference } = scenario;
  const viewer = { ...customer, now: new Date('2026-01-22T00:00:00Z') };
  const result = await commerce.getConfirmedCustomerOrder(viewer, { orderReference });
  if (!result.ok) throw new Error(`Expected the customer's order, received ${result.error.code}`);
  scenario.order = result.value;

  const otherCustomer = {
    ...viewer, principal: { ...viewer.principal, id: randomUUID() as ExecutionContext['principal']['id'] },
  };
  expect(await commerce.getConfirmedCustomerOrder(otherCustomer, { orderReference })).toEqual(missing);
  expect(await commerce.getConfirmedCustomerOrder({
    ...viewer, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, { orderReference })).toEqual(missing);
});

Then('the customer receives the confirmed order details, including the latest known status', async ({ commerceScenario }) => {
  const { commerce, customer, orderReference, order } = orderFor(commerceScenario);
  expect(order).toEqual({
    orderReference, product, quantity: 2, unitPriceMinor: 12_500, currency: 'USD', deliveryDate, status: 'fulfillment_started',
  });
  expect(await commerce.getConfirmedCustomerOrder(customer, { orderReference })).toMatchObject({
    ok: true, value: { status: 'confirmed' },
  });
});
