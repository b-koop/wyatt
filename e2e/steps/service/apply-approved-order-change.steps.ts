import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { CommerceScenario } from '../../support/commerce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const orders = new WeakMap<CommerceScenario, Awaited<ReturnType<CommerceScenario['prepareAccounts']>> & {
  orderReference: string;
  requestReference: string;
  offerId: string;
}>();
const originalDate = '2026-01-27';
const revisedDate = '2026-01-29';
const approvedAt = new Date('2026-01-21T00:00:00Z');
const appliedAt = new Date('2026-01-22T00:00:00Z');
const product = 'Installation kit';
const accepted = { ok: true, value: true };
const forbidden = { ok: false, error: { code: 'forbidden' } };
const missing = { ok: false, error: { code: 'not_found' } };
const insufficient = { ok: false, error: { code: 'conflict', details: { reason: 'insufficient_supply' } } };

function orderFor(scenario: CommerceScenario) {
  const order = orders.get(scenario);
  if (!order) throw new Error('Expected an approved order change');
  return order;
}

function withPermission(context: ExecutionContext, permission: string, now: Date): ExecutionContext {
  return { ...context, now, principal: { ...context.principal, permissions: [permission] } };
}

Given('an order change has been approved before fulfillment is complete', async ({ commerceScenario }) => {
  const actors = await commerceScenario.prepareAccounts();
  const { commerce, publisher, sales, customer, fulfillment } = actors;
  const offerId = randomUUID();
  const orderReference = randomUUID();
  const requestReference = randomUUID();
  const requester = withPermission(customer, 'commerce.order.change.request', customer.now);
  const owner = withPermission(sales, 'commerce.order.change.approve', approvedAt);
  const delivery = withPermission(fulfillment, 'commerce.order.change.apply', appliedAt);

  expect(await commerce.publishOrderOffer(publisher, {
    offerId, product, deliveryDate: originalDate, availableQuantity: 4, unitPriceMinor: 12_500, currency: 'USD',
  })).toEqual(accepted);
  expect(await commerce.confirmCustomerOrder(sales, {
    offerId, orderReference, customerPrincipalId: customer.principal.id, quantity: 2,
  })).toMatchObject({ ok: true, value: { status: 'confirmed' } });
  expect(await commerce.requestCustomerOrderChange(requester, {
    orderReference, requestReference, requestedQuantity: 3, requestedDeliveryDate: revisedDate,
  })).toMatchObject({ ok: true, value: { status: 'pending_review' } });

  expect(await commerce.applyApprovedCustomerOrderChange(delivery, { requestReference })).toEqual(missing);
  const otherReviewer = withPermission(fulfillment, 'commerce.order.change.approve', approvedAt);
  expect(await commerce.approveCustomerOrderChange(otherReviewer, { requestReference })).toEqual(missing);
  expect(await commerce.approveCustomerOrderChange(owner, { requestReference })).toEqual(accepted);

  const oversizedRequest = randomUUID();
  expect(await commerce.requestCustomerOrderChange(requester, {
    orderReference, requestReference: oversizedRequest, requestedQuantity: 5,
  })).toMatchObject({ ok: true });
  expect(await commerce.approveCustomerOrderChange(owner, { requestReference: oversizedRequest })).toEqual(accepted);
  expect(await commerce.applyApprovedCustomerOrderChange(delivery, { requestReference: oversizedRequest })).toEqual(insufficient);
  expect(await commerce.getConfirmedCustomerOrder({ ...customer, now: appliedAt }, { orderReference }))
    .toMatchObject({ ok: true, value: { quantity: 2, deliveryDate: originalDate } });
  orders.set(commerceScenario, { ...actors, offerId, orderReference, requestReference });
});

When('the delivery owner applies the approved change', async ({ commerceScenario }) => {
  const { commerce, customer, fulfillment, requestReference } = orderFor(commerceScenario);
  const delivery = withPermission(fulfillment, 'commerce.order.change.apply', appliedAt);
  expect(await commerce.applyApprovedCustomerOrderChange(customer, { requestReference })).toEqual(forbidden);
  expect(await commerce.applyApprovedCustomerOrderChange({
    ...delivery, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, { requestReference })).toEqual(missing);
  expect(await Promise.all([
    commerce.applyApprovedCustomerOrderChange(delivery, { requestReference }),
    commerce.applyApprovedCustomerOrderChange(delivery, { requestReference }),
  ])).toEqual([accepted, accepted]);
});

Then('the delivery team can distinguish the revised requirements from the superseded details', async ({ commerceScenario }) => {
  const { commerce, fulfillment, orderReference, requestReference } = orderFor(commerceScenario);
  const reviewer = { ...fulfillment, now: appliedAt };
  expect(await commerce.getAppliedCustomerOrderChange(reviewer, { requestReference })).toEqual({
    ok: true, value: {
      orderReference, requestReference,
      superseded: { quantity: 2, deliveryDate: originalDate },
      revised: { quantity: 3, deliveryDate: revisedDate },
      appliedAt,
    },
  });
  expect(await commerce.getOrderForFulfillment(reviewer, { orderReference })).toMatchObject({
    ok: true, value: { quantity: 3, deliveryDate: revisedDate },
  });
});

Then('the customer-facing status reflects the revised commitment', async ({ commerceScenario }) => {
  const { commerce, customer, sales, fulfillment, offerId, orderReference } = orderFor(commerceScenario);
  expect(await commerce.getConfirmedCustomerOrder({ ...customer, now: approvedAt }, { orderReference }))
    .toMatchObject({ ok: true, value: { quantity: 2, deliveryDate: originalDate } });
  expect(await commerce.getConfirmedCustomerOrder({ ...customer, now: appliedAt }, { orderReference })).toEqual({
    ok: true, value: {
      orderReference, product, unitPriceMinor: 12_500, currency: 'USD', quantity: 3, deliveryDate: revisedDate, status: 'confirmed',
    },
  });
  const input = { offerId, customerPrincipalId: customer.principal.id };
  const salesperson = { ...sales, now: appliedAt };
  expect(await commerce.confirmCustomerOrder(salesperson, { ...input, orderReference, quantity: 2 }))
    .toMatchObject({ ok: true, value: { quantity: 2, deliveryDate: originalDate } });
  expect(await commerce.confirmCustomerOrder(salesperson, { ...input, orderReference: randomUUID(), quantity: 1 }))
    .toMatchObject({ ok: true });
  expect(await commerce.confirmCustomerOrder(salesperson, { ...input, orderReference: randomUUID(), quantity: 1 }))
    .toEqual(insufficient);

  const reductionReference = randomUUID();
  const requester = withPermission(customer, 'commerce.order.change.request', appliedAt);
  const owner = withPermission(sales, 'commerce.order.change.approve', appliedAt);
  const delivery = withPermission(fulfillment, 'commerce.order.change.apply', appliedAt);
  expect(await commerce.requestCustomerOrderChange(requester, {
    orderReference, requestReference: reductionReference, requestedQuantity: 2,
  })).toMatchObject({ ok: true });
  expect(await commerce.approveCustomerOrderChange(owner, { requestReference: reductionReference })).toEqual(accepted);
  expect(await commerce.applyApprovedCustomerOrderChange(delivery, { requestReference: reductionReference })).toEqual(accepted);
  expect(await commerce.getConfirmedCustomerOrder({ ...customer, now: appliedAt }, { orderReference }))
    .toMatchObject({ ok: true, value: { quantity: 2, deliveryDate: revisedDate } });
  expect(await commerce.getAppliedCustomerOrderChange({ ...fulfillment, now: appliedAt }, { requestReference: reductionReference }))
    .toMatchObject({
      ok: true, value: { superseded: { quantity: 3, deliveryDate: revisedDate }, revised: { quantity: 2, deliveryDate: revisedDate } },
    });
  expect(await commerce.confirmCustomerOrder(salesperson, { ...input, orderReference: randomUUID(), quantity: 1 }))
    .toMatchObject({ ok: true });
});
