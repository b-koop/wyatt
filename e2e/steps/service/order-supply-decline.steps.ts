import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { OrderAvailability } from '@wyatt/commerce';
import type { ExecutionContext } from '@wyatt/kernel';
import type { CommerceScenario } from '../../support/commerce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const scenarios = new WeakMap<CommerceScenario, Awaited<ReturnType<CommerceScenario['prepareAccounts']>> & {
  offerId: string;
  alternativeId: string;
  availability?: OrderAvailability;
}>();
const product = 'Installation kit';
const requestedDate = '2026-01-27';
const alternativeDate = '2026-01-29';
const quantity = 2;
const accepted = { ok: true, value: true };
const insufficientSupply = { ok: false, error: { code: 'conflict', details: { reason: 'insufficient_supply' } } };

function requestFor(scenario: CommerceScenario) {
  const request = scenarios.get(scenario);
  if (!request) throw new Error('Expected a request for an unavailable offer');
  return request;
}

Given('a customer requests an offering for a date when supply or delivery capacity is unavailable', async ({ commerceScenario }) => {
  const actors = await commerceScenario.prepareAccounts();
  const { commerce, publisher } = actors;
  const offerId = randomUUID();
  const alternativeId = randomUUID();
  const terms = { product, unitPriceMinor: 12_500, currency: 'USD' };
  expect(await commerce.publishOrderOffer(publisher, {
    ...terms, offerId, availableQuantity: 1, deliveryDate: requestedDate,
  })).toEqual(accepted);
  expect(await commerce.publishOrderOffer(publisher, {
    ...terms, offerId: alternativeId, availableQuantity: quantity, deliveryDate: alternativeDate,
  })).toEqual(accepted);
  expect(await commerce.publishOrderOffer(publisher, {
    ...terms, offerId: randomUUID(), product: 'Other product', availableQuantity: quantity, deliveryDate: '2026-01-28',
  })).toEqual(accepted);
  scenarios.set(commerceScenario, { ...actors, offerId, alternativeId });
});

When('the sales representative checks availability', async ({ commerceScenario }) => {
  const scenario = requestFor(commerceScenario);
  const { commerce, sales, customer, offerId } = scenario;
  const input = { offerId, quantity, requestedDeliveryDate: requestedDate };
  expect(await commerce.checkOrderAvailability(customer, input)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await commerce.checkOrderAvailability({
    ...sales, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, input)).toEqual({ ok: false, error: { code: 'not_found' } });
  const result = await commerce.checkOrderAvailability(sales, input);
  if (!result.ok) throw new Error(`Expected an availability outcome, received ${result.error.code}`);
  scenario.availability = result.value;
});

Then('the customer is told that the requested order cannot be confirmed as requested', async ({ commerceScenario }) => {
  const { commerce, sales, customer, offerId, availability } = requestFor(commerceScenario);
  const orderReference = randomUUID();
  expect(availability).toMatchObject({
    status: 'unavailable', reason: 'insufficient_supply', requestedDeliveryDate: requestedDate, quantity,
  });
  expect(await commerce.confirmCustomerOrder(sales, {
    orderReference, customerPrincipalId: customer.principal.id, offerId, quantity,
  })).toEqual(insufficientSupply);
  expect(await commerce.getConfirmedCustomerOrder(customer, { orderReference }))
    .toEqual({ ok: false, error: { code: 'not_found' } });
});

Then('any alternative is presented as an option rather than a confirmed commitment', async ({ commerceScenario }) => {
  const { commerce, sales, customer, offerId, alternativeId, availability } = requestFor(commerceScenario);
  expect(availability).toEqual({
    status: 'unavailable', reason: 'insufficient_supply', requestedDeliveryDate: requestedDate, quantity,
    alternative: { status: 'option', offerId: alternativeId, product, deliveryDate: alternativeDate, unitPriceMinor: 12_500, currency: 'USD' },
  });
  expect(await commerce.checkOrderAvailability(sales, { offerId: alternativeId, quantity, requestedDeliveryDate: alternativeDate }))
    .toEqual({ ok: true, value: { status: 'available_for_confirmation', requestedDeliveryDate: alternativeDate, quantity } });
  expect(await commerce.confirmCustomerOrder(sales, {
    orderReference: randomUUID(), customerPrincipalId: customer.principal.id, offerId: alternativeId, quantity,
  })).toMatchObject({ ok: true, value: { status: 'confirmed', deliveryDate: alternativeDate } });
  expect(await commerce.checkOrderAvailability(sales, { offerId, quantity, requestedDeliveryDate: requestedDate }))
    .toEqual({
      ok: true, value: { status: 'unavailable', reason: 'insufficient_supply', requestedDeliveryDate: requestedDate, quantity, alternative: null },
    });
  expect(await commerce.checkOrderAvailability(sales, { offerId, quantity: 1, requestedDeliveryDate: alternativeDate }))
    .toEqual({
      ok: true, value: {
        status: 'unavailable', reason: 'delivery_date_unavailable', requestedDeliveryDate: alternativeDate, quantity: 1, alternative: null,
      },
    });
});
