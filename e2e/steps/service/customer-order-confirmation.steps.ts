import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { CommerceScenario } from '../../support/commerce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const scenarios = new WeakMap<CommerceScenario, Awaited<ReturnType<CommerceScenario['prepareAccounts']>> & {
  offerId: string;
  orderReference: string;
}>();
const product = 'Installation kit';
const deliveryDate = '2026-01-27';
const currency = 'USD';
const unitPriceMinor = 12_500;
const forbidden = { ok: false, error: { code: 'forbidden' } };
const missing = { ok: false, error: { code: 'not_found' } };

function scenarioFor(scenario: CommerceScenario) {
  const prepared = scenarios.get(scenario);
  if (!prepared) throw new Error('Expected customer order details');
  return prepared;
}

Given('a customer has selected an offered product with the order details supplied', async ({ commerceScenario }) => {
  const actors = await commerceScenario.prepareAccounts();
  const offerId = randomUUID();
  const offer = { offerId, product, availableQuantity: 3, unitPriceMinor, currency, deliveryDate };
  expect(await actors.commerce.publishOrderOffer(actors.sales, offer)).toEqual(forbidden);
  expect(await actors.commerce.publishOrderOffer(actors.publisher, offer)).toEqual({ ok: true, value: true });
  scenarios.set(commerceScenario, { ...actors, offerId, orderReference: randomUUID() });
});

When('the sales representative submits the order', async ({ commerceScenario }) => {
  const { commerce, sales, customer, offerId, orderReference } = scenarioFor(commerceScenario);
  const input = { offerId, orderReference, customerPrincipalId: customer.principal.id, quantity: 2 };
  expect(await commerce.confirmCustomerOrder(customer, input)).toEqual(forbidden);
  const [first, retry] = await Promise.all([
    commerce.confirmCustomerOrder(sales, input),
    commerce.confirmCustomerOrder(sales, input),
  ]);
  expect(first).toMatchObject({ ok: true, value: { orderReference } });
  expect(retry).toEqual(first);
  expect(await commerce.confirmCustomerOrder(sales, { ...input, quantity: 1 })).toEqual({
    ok: false, error: { code: 'conflict' },
  });
  const unavailableOrder = randomUUID();
  expect(await commerce.confirmCustomerOrder(sales, { ...input, orderReference: unavailableOrder })).toEqual({
    ok: false, error: { code: 'conflict', details: { reason: 'insufficient_supply' } },
  });
  expect(await commerce.getConfirmedCustomerOrder(customer, { orderReference: unavailableOrder })).toEqual(missing);

  const competingOrders = await Promise.all([randomUUID(), randomUUID()].map(reference =>
    commerce.confirmCustomerOrder(sales, { ...input, orderReference: reference, quantity: 1 }),
  ));
  expect(competingOrders).toEqual(expect.arrayContaining([
    expect.objectContaining({ ok: true }),
    { ok: false, error: { code: 'conflict', details: { reason: 'insufficient_supply' } } },
  ]));
});

Then('the customer receives an order reference, including the agreed order details', async ({ commerceScenario }) => {
  const { commerce, customer, orderReference } = scenarioFor(commerceScenario);
  expect(await commerce.getConfirmedCustomerOrder(customer, { orderReference })).toEqual({
    ok: true, value: { orderReference, product, quantity: 2, unitPriceMinor, currency, deliveryDate, status: 'confirmed' },
  });
  const otherCustomer = {
    ...customer, principal: { ...customer.principal, id: randomUUID() as ExecutionContext['principal']['id'] },
  };
  expect(await commerce.getConfirmedCustomerOrder(otherCustomer, { orderReference })).toEqual(missing);
});

Then('the order is available to the team responsible for fulfillment', async ({ commerceScenario }) => {
  const { commerce, fulfillment, sales, customer, orderReference } = scenarioFor(commerceScenario);
  expect(await commerce.getOrderForFulfillment(customer, { orderReference })).toEqual(forbidden);
  expect(await commerce.getOrderForFulfillment(sales, { orderReference })).toEqual(forbidden);
  expect(await commerce.getOrderForFulfillment(fulfillment, { orderReference })).toEqual({
    ok: true, value: { orderReference, product, quantity: 2, deliveryDate, status: 'confirmed' },
  });
  expect(await commerce.getOrderForFulfillment({
    ...fulfillment, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, { orderReference })).toEqual(missing);
});
