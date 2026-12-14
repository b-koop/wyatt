import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { DeliverySupportReceipt } from '@wyatt/commerce';
import type { ExecutionContext } from '@wyatt/kernel';
import type { CommerceScenario } from '../../support/commerce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const scenarios = new WeakMap<CommerceScenario, Awaited<ReturnType<CommerceScenario['prepareAccounts']>> & {
  orderReference: string;
  requestReference: string;
  requester: ExecutionContext;
  supportOwner: ExecutionContext;
  receipt?: DeliverySupportReceipt;
}>();
const message = 'The installation kit did not arrive.\nPlease help arrange another delivery.';
const accepted = { ok: true, value: true };
const missing = { ok: false, error: { code: 'not_found' } };
const forbidden = { ok: false, error: { code: 'forbidden' } };

function requestFor(scenario: CommerceScenario) {
  const request = scenarios.get(scenario);
  if (!request) throw new Error('Expected an order with a delivery exception');
  return request;
}

Given('a customer has an order with a delivery exception', async ({ commerceScenario }) => {
  const actors = await commerceScenario.prepareAccounts();
  const { commerce, publisher, sales, fulfillment, customer } = actors;
  const offerId = randomUUID();
  const orderReference = randomUUID();
  const requestReference = randomUUID();
  const supportOwner = {
    ...fulfillment, principal: { ...fulfillment.principal, id: randomUUID() as ExecutionContext['principal']['id'],
      permissions: ['commerce.delivery_support.review'] },
  };
  const router = { ...sales, principal: { ...sales.principal, permissions: ['commerce.delivery_support.assign'] } };
  const requester = { ...customer, principal: { ...customer.principal, permissions: ['commerce.delivery_support.request'] } };

  expect(await commerce.publishOrderOffer(publisher, {
    offerId, product: 'Installation kit', availableQuantity: 2, unitPriceMinor: 12_500, currency: 'USD', deliveryDate: '2026-01-27',
  })).toEqual(accepted);
  expect(await commerce.confirmCustomerOrder(sales, {
    offerId, orderReference, customerPrincipalId: customer.principal.id, quantity: 2,
  })).toMatchObject({ ok: true });
  expect(await commerce.recordFailedDeliveryAttempt({
    ...fulfillment, principal: { ...fulfillment.principal, permissions: ['commerce.order.delivery_failure.report'] },
  }, {
    orderReference, attemptReference: randomUUID(), reason: 'Recipient site closed', nextAction: 'Arrange another delivery',
  })).toEqual(accepted);
  expect(await commerce.getConfirmedCustomerOrder(customer, { orderReference }))
    .toMatchObject({ ok: true, value: { status: 'delivery_failed' } });

  const route = { orderReference, supportOwnerPrincipalId: supportOwner.principal.id };
  expect(await commerce.assignDeliverySupportOwner(customer, route)).toEqual(forbidden);
  expect(await commerce.assignDeliverySupportOwner({
    ...router, principal: { ...router.principal, id: fulfillment.principal.id },
  }, route)).toEqual(missing);
  expect(await commerce.submitDeliverySupportRequest(requester, { orderReference, requestReference, message }))
    .toEqual({ ok: false, error: { code: 'conflict', details: { reason: 'support_owner_unassigned' } } });
  expect(await commerce.assignDeliverySupportOwner(router, route)).toEqual(accepted);
  expect(await commerce.assignDeliverySupportOwner(router, route)).toEqual(accepted);
  expect(await commerce.assignDeliverySupportOwner(router, { ...route, supportOwnerPrincipalId: fulfillment.principal.id }))
    .toEqual({ ok: false, error: { code: 'conflict' } });
  scenarios.set(commerceScenario, { ...actors, requester, supportOwner, orderReference, requestReference });
});

When('the customer submits a support request with the order reference', async ({ commerceScenario }) => {
  const scenario = requestFor(commerceScenario);
  const { commerce, requester, orderReference, requestReference } = scenario;
  const input = { orderReference, requestReference, message };
  const otherCustomer = {
    ...requester, principal: { ...requester.principal, id: randomUUID() as ExecutionContext['principal']['id'] },
  };
  expect(await commerce.submitDeliverySupportRequest(otherCustomer, input)).toEqual(missing);
  expect(await commerce.submitDeliverySupportRequest({
    ...requester, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, input)).toEqual(missing);
  const [first, retry] = await Promise.all([
    commerce.submitDeliverySupportRequest(requester, input),
    commerce.submitDeliverySupportRequest(requester, input),
  ]);
  if (!first.ok) throw new Error(`Expected a support request receipt, received ${first.error.code}`);
  expect(retry).toEqual(first);
  expect(await commerce.submitDeliverySupportRequest(requester, { ...input, message: 'Different message' }))
    .toEqual({ ok: false, error: { code: 'conflict' } });
  scenario.receipt = first.value;
});

Then('the customer receives a request reference, including current status', async ({ commerceScenario }) => {
  const { receipt, orderReference, requestReference } = requestFor(commerceScenario);
  expect(receipt).toEqual({ requestReference, orderReference, status: 'open' });
});

Then('the request is available to an assigned support owner', async ({ commerceScenario }) => {
  const { commerce, requester, supportOwner, fulfillment, orderReference, requestReference } = requestFor(commerceScenario);
  const otherOwner = { ...supportOwner, principal: { ...supportOwner.principal, id: fulfillment.principal.id } };
  expect(await commerce.getAssignedDeliverySupportRequest(otherOwner, { requestReference })).toEqual(missing);
  expect(await commerce.getAssignedDeliverySupportRequest(requester, { requestReference })).toEqual(forbidden);
  expect(await commerce.getAssignedDeliverySupportRequest(supportOwner, { requestReference })).toEqual({
    ok: true, value: { requestReference, orderReference, status: 'open', message, submittedAt: requester.now },
  });
});
