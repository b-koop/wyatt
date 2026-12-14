import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { CommerceScenario } from '../../support/commerce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const attempts = new WeakMap<CommerceScenario, Awaited<ReturnType<CommerceScenario['prepareAccounts']>> & {
  orderReference: string;
  attemptReference: string;
  delivery: ExecutionContext;
}>();
const product = 'Installation kit';
const deliveryDate = '2026-01-27';
const reason = 'The receiving site was closed';
const nextAction = 'Contact the recipient to arrange another attempt';
const accepted = { ok: true, value: true };
const missing = { ok: false, error: { code: 'not_found' } };
const forbidden = { ok: false, error: { code: 'forbidden' } };

function attemptFor(scenario: CommerceScenario) {
  const attempt = attempts.get(scenario);
  if (!attempt) throw new Error('Expected a delivery attempt for a confirmed order');
  return attempt;
}

Given('a carrier or service team reports that an accepted delivery did not reach the customer', async ({ commerceScenario }) => {
  const actors = await commerceScenario.prepareAccounts();
  const { commerce, publisher, sales, customer, fulfillment } = actors;
  const offerId = randomUUID();
  const orderReference = randomUUID();
  const attemptReference = randomUUID();
  const delivery = {
    ...fulfillment,
    now: new Date('2026-01-22T00:00:00Z'),
    principal: { ...fulfillment.principal, permissions: ['commerce.order.delivery_failure.report'] },
  };
  expect(await commerce.publishOrderOffer(publisher, {
    offerId, product, deliveryDate, availableQuantity: 2, unitPriceMinor: 12_500, currency: 'USD',
  })).toEqual(accepted);
  expect(await commerce.confirmCustomerOrder(sales, {
    offerId, orderReference, customerPrincipalId: customer.principal.id, quantity: 2,
  })).toMatchObject({ ok: true, value: { status: 'confirmed' } });
  expect(await commerce.startOrderFulfillment({
    ...delivery,
    now: new Date('2026-01-21T00:00:00Z'),
    principal: { ...delivery.principal, permissions: ['commerce.order.fulfillment.start'] },
  }, { orderReference })).toEqual(accepted);
  attempts.set(commerceScenario, { ...actors, orderReference, attemptReference, delivery });
});

When('the delivery team records the failed attempt', async ({ commerceScenario }) => {
  const { commerce, customer, delivery, orderReference, attemptReference } = attemptFor(commerceScenario);
  const input = { orderReference, attemptReference, reason, nextAction };
  expect(await commerce.recordFailedDeliveryAttempt(customer, input)).toEqual(forbidden);
  expect(await commerce.recordFailedDeliveryAttempt(delivery, { ...input, orderReference: randomUUID() })).toEqual(missing);
  expect(await commerce.recordFailedDeliveryAttempt(delivery, { ...input, nextAction: ' ' }))
    .toEqual({ ok: false, error: { code: 'invalid_input' } });
  expect(await commerce.recordFailedDeliveryAttempt({
    ...delivery, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, input)).toEqual(missing);
  expect(await Promise.all([
    commerce.recordFailedDeliveryAttempt(delivery, input),
    commerce.recordFailedDeliveryAttempt(delivery, input),
  ])).toEqual([accepted, accepted]);
  expect(await commerce.recordFailedDeliveryAttempt(delivery, { ...input, reason: 'Different reason' })).toEqual({
    ok: false, error: { code: 'conflict' },
  });
});

Then('the customer-facing order status identifies that delivery was not completed', async ({ commerceScenario }) => {
  const { commerce, customer, delivery, orderReference } = attemptFor(commerceScenario);
  expect(await commerce.getConfirmedCustomerOrder({ ...customer, now: new Date('2026-01-21T00:00:00Z') }, { orderReference }))
    .toMatchObject({ ok: true, value: { status: 'fulfillment_started' } });
  expect(await commerce.getConfirmedCustomerOrder({ ...customer, now: delivery.now }, { orderReference })).toEqual({
    ok: true, value: {
      orderReference, product, quantity: 2, unitPriceMinor: 12_500, currency: 'USD', deliveryDate, status: 'delivery_failed',
    },
  });
});

Then('the responsible team can review the reason, then identify the next available action', async ({ commerceScenario }) => {
  const { commerce, customer, delivery, fulfillment, orderReference, attemptReference } = attemptFor(commerceScenario);
  const reviewer = {
    ...fulfillment,
    now: delivery.now,
    principal: { ...fulfillment.principal, permissions: ['commerce.order.delivery_failure.review'] },
  };
  expect(await commerce.getFailedDeliveryAttempt(customer, { attemptReference })).toEqual(forbidden);
  expect(await commerce.getFailedDeliveryAttempt({
    ...reviewer, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, { attemptReference })).toEqual(missing);
  expect(await commerce.getFailedDeliveryAttempt(reviewer, { attemptReference })).toEqual({
    ok: true, value: { orderReference, attemptReference, reason, nextAction, reportedAt: delivery.now },
  });
});
