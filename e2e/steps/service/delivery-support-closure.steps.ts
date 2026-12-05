import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { CommerceScenario } from '../../support/commerce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const requests = new WeakMap<CommerceScenario, Awaited<ReturnType<CommerceScenario['prepareAccounts']>> & {
  orderReference: string;
  requestReference: string;
  requester: ExecutionContext;
}>();
const message = 'The installation kit did not arrive.';
const resolution = 'The replacement kit was delivered and accepted.';
const resolvedAt = new Date('2026-01-21T10:00:00Z');
const closedAt = new Date('2026-01-22T10:00:00Z');
const retainUntil = new Date('2026-02-21T10:00:00Z');
const accepted = { ok: true, value: true };
const missing = { ok: false, error: { code: 'not_found' } };
const forbidden = { ok: false, error: { code: 'forbidden' } };

function requestFor(scenario: CommerceScenario) {
  const request = requests.get(scenario);
  if (!request) throw new Error('Expected an owned support request with a resolution');
  return request;
}

function withPermission(context: ExecutionContext, permission: string, now = context.now): ExecutionContext {
  return { ...context, now, principal: { ...context.principal, permissions: [permission] } };
}

Given('a support owner has provided a resolution that the customer can review', async ({ commerceScenario }) => {
  const actors = await commerceScenario.prepareAccounts();
  const { commerce, publisher, sales, fulfillment, customer } = actors;
  const offerId = randomUUID();
  const orderReference = randomUUID();
  const requestReference = randomUUID();
  const requester = withPermission(customer, 'commerce.delivery_support.request');

  expect(await commerce.publishOrderOffer(publisher, {
    offerId, product: 'Installation kit', availableQuantity: 1, unitPriceMinor: 12_500, currency: 'USD', deliveryDate: '2026-01-27',
  })).toEqual(accepted);
  expect(await commerce.confirmCustomerOrder(sales, {
    offerId, orderReference, customerPrincipalId: customer.principal.id, quantity: 1,
  })).toMatchObject({ ok: true });
  expect(await commerce.assignDeliverySupportOwner(withPermission(sales, 'commerce.delivery_support.assign'), {
    orderReference, supportOwnerPrincipalId: fulfillment.principal.id,
  })).toEqual(accepted);
  expect(await commerce.submitDeliverySupportRequest(requester, { orderReference, requestReference, message }))
    .toMatchObject({ ok: true, value: { status: 'open' } });

  expect(await commerce.configureDeliverySupportRetention(customer, { retainForDays: 30 })).toEqual(forbidden);
  expect(await commerce.configureDeliverySupportRetention(withPermission(sales, 'commerce.delivery_support.retention.configure'), {
    retainForDays: 30,
  })).toEqual(accepted);
  expect(await commerce.closeDeliverySupportRequest(withPermission(fulfillment, 'commerce.delivery_support.close'), { requestReference }))
    .toEqual({ ok: false, error: { code: 'conflict', details: { reason: 'resolution_required' } } });
  expect(await commerce.recordDeliverySupportResponseCommitment(withPermission(fulfillment, 'commerce.delivery_support.commit_response'), {
    requestReference, responseDueAt: new Date('2026-01-21T09:00:00Z'),
    reviewerPrincipalId: sales.principal.id, nextUpdateWithinMinutes: 120,
  })).toEqual(accepted);

  expect(await commerce.recordDeliverySupportResolution(withPermission(fulfillment, 'commerce.delivery_support.resolve', resolvedAt), {
    requestReference, resolution,
  })).toEqual(accepted);
  expect(await commerce.getOwnDeliverySupportResolution({ ...requester, now: resolvedAt }, { requestReference })).toEqual({
    ok: true, value: {
      orderReference, requestReference, status: 'resolved', message, resolution, resolvedAt, closedAt: null, retainUntil: null,
    },
  });
  requests.set(commerceScenario, { ...actors, requester, orderReference, requestReference });
});

When('the support owner closes the request', async ({ commerceScenario }) => {
  const { commerce, fulfillment, sales, requester, requestReference } = requestFor(commerceScenario);
  const owner = withPermission(fulfillment, 'commerce.delivery_support.close', closedAt);
  expect(await commerce.closeDeliverySupportRequest(requester, { requestReference })).toEqual(forbidden);
  expect(await commerce.closeDeliverySupportRequest(withPermission(sales, 'commerce.delivery_support.close', closedAt), { requestReference }))
    .toEqual(missing);
  expect(await Promise.all([
    commerce.closeDeliverySupportRequest(owner, { requestReference }),
    commerce.closeDeliverySupportRequest(owner, { requestReference }),
  ])).toEqual([accepted, accepted]);
  expect(await commerce.closeDeliverySupportRequest({ ...owner, now: retainUntil }, { requestReference })).toEqual(accepted);
  expect(await commerce.escalateDeliverySupportRequest({ ...requester, now: closedAt }, { requestReference }))
    .toEqual({ ok: false, error: { code: 'conflict', details: { reason: 'request_resolved' } } });
  expect(await commerce.getAssignedDeliverySupportEscalation(
    withPermission(sales, 'commerce.delivery_support.escalation.review', closedAt), { requestReference },
  )).toEqual(missing);
});

Then('the customer can see the resolution, including closure status', async ({ commerceScenario }) => {
  const { commerce, requester, orderReference, requestReference } = requestFor(commerceScenario);
  expect(await commerce.getOwnDeliverySupportResolution({ ...requester, now: closedAt }, { requestReference })).toEqual({
    ok: true, value: { orderReference, requestReference, status: 'closed', message, resolution, resolvedAt, closedAt, retainUntil },
  });
  expect(await commerce.getOwnDeliverySupportStatus({ ...requester, now: closedAt }, { requestReference }))
    .toMatchObject({ ok: true, value: { status: 'closed' } });
});

Then("the request remains available under the organization's retention policy", async ({ commerceScenario }) => {
  const { commerce, requester, sales, orderReference, requestReference } = requestFor(commerceScenario);
  expect(await commerce.configureDeliverySupportRetention(withPermission(sales, 'commerce.delivery_support.retention.configure', retainUntil), {
    retainForDays: 7,
  })).toEqual(accepted);
  expect(await commerce.getOwnDeliverySupportResolution({ ...requester, now: retainUntil }, { requestReference })).toEqual({
    ok: true, value: { orderReference, requestReference, status: 'closed', message, resolution, resolvedAt, closedAt, retainUntil },
  });
  expect(await commerce.getOwnDeliverySupportResolution({
    ...requester, now: retainUntil, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, { requestReference })).toEqual(missing);
});
