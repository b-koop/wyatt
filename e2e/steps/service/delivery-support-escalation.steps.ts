import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { DeliverySupportEscalationReceipt } from '@wyatt/commerce';
import type { ExecutionContext } from '@wyatt/kernel';
import type { CommerceScenario } from '../../support/commerce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const cases = new WeakMap<CommerceScenario, Awaited<ReturnType<CommerceScenario['prepareAccounts']>> & {
  requestReference: string;
  orderReference: string;
  requester: ExecutionContext;
  escalationReviewer: ExecutionContext;
  receipt?: DeliverySupportEscalationReceipt;
}>();
const message = 'No replacement delivery was arranged.';
const responseDueAt = new Date('2026-01-21T10:00:00Z');
const escalatedAt = new Date('2026-01-21T10:01:00Z');
const nextUpdateAt = new Date('2026-01-21T12:01:00Z');
const accepted = { ok: true, value: true };
const missing = { ok: false, error: { code: 'not_found' } };
const forbidden = { ok: false, error: { code: 'forbidden' } };

function caseFor(scenario: CommerceScenario) {
  const supportCase = cases.get(scenario);
  if (!supportCase) throw new Error('Expected a support request with a response commitment');
  return supportCase;
}

function withPermission(context: ExecutionContext, permission: string): ExecutionContext {
  return { ...context, principal: { ...context.principal, permissions: [permission] } };
}

Given('a customer request remains unresolved after the response commitment communicated to the customer', async ({ commerceScenario }) => {
  const actors = await commerceScenario.prepareAccounts();
  const { commerce, publisher, sales, customer, fulfillment } = actors;
  const offerId = randomUUID();
  const orderReference = randomUUID();
  const requestReference = randomUUID();
  const requester = withPermission(customer, 'commerce.delivery_support.request');
  const owner = withPermission(fulfillment, 'commerce.delivery_support.commit_response');
  const escalationReviewer = withPermission({
    ...fulfillment, principal: { ...fulfillment.principal, id: randomUUID() as ExecutionContext['principal']['id'] },
  }, 'commerce.delivery_support.escalation.review');
  expect(await commerce.publishOrderOffer(publisher, {
    offerId, product: 'Installation kit', availableQuantity: 1, unitPriceMinor: 12_500, currency: 'USD', deliveryDate: '2026-01-27',
  })).toEqual(accepted);
  expect(await commerce.confirmCustomerOrder(sales, {
    offerId, orderReference, customerPrincipalId: customer.principal.id, quantity: 1,
  })).toMatchObject({ ok: true });
  expect(await commerce.assignDeliverySupportOwner(withPermission(sales, 'commerce.delivery_support.assign'), {
    orderReference, supportOwnerPrincipalId: owner.principal.id,
  })).toEqual(accepted);
  expect(await commerce.submitDeliverySupportRequest(requester, { orderReference, requestReference, message }))
    .toMatchObject({ ok: true, value: { status: 'open' } });

  const commitment = { requestReference, responseDueAt, reviewerPrincipalId: escalationReviewer.principal.id, nextUpdateWithinMinutes: 120 };
  expect(await commerce.recordDeliverySupportResponseCommitment(requester, commitment)).toEqual(forbidden);
  expect(await commerce.recordDeliverySupportResponseCommitment(
    withPermission(sales, 'commerce.delivery_support.commit_response'), commitment,
  )).toEqual(missing);
  expect(await commerce.recordDeliverySupportResponseCommitment(owner, commitment)).toEqual(accepted);
  expect(await commerce.recordDeliverySupportResponseCommitment({ ...owner, now: escalatedAt }, commitment)).toEqual(accepted);
  expect(await commerce.recordDeliverySupportResponseCommitment(owner, { ...commitment, nextUpdateWithinMinutes: 60 }))
    .toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await commerce.getOwnDeliverySupportStatus(requester, { requestReference })).toEqual({
    ok: true, value: { orderReference, requestReference, status: 'open', responseDueAt, nextUpdateAt: null },
  });
  cases.set(commerceScenario, { ...actors, requester, escalationReviewer, orderReference, requestReference });
});

When('the customer asks for escalation', async ({ commerceScenario }) => {
  const supportCase = caseFor(commerceScenario);
  const { commerce, requester, requestReference } = supportCase;
  expect(await commerce.escalateDeliverySupportRequest({ ...requester, now: responseDueAt }, { requestReference }))
    .toEqual({ ok: false, error: { code: 'conflict', details: { reason: 'response_deadline_not_passed' } } });
  const customer = { ...requester, now: escalatedAt };
  const otherCustomer = {
    ...customer, principal: { ...customer.principal, id: randomUUID() as ExecutionContext['principal']['id'] },
  };
  expect(await commerce.escalateDeliverySupportRequest(otherCustomer, { requestReference })).toEqual(missing);
  expect(await commerce.escalateDeliverySupportRequest({
    ...customer, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, { requestReference })).toEqual(missing);
  const [first, retry] = await Promise.all([
    commerce.escalateDeliverySupportRequest(customer, { requestReference }),
    commerce.escalateDeliverySupportRequest(customer, { requestReference }),
  ]);
  if (!first.ok) throw new Error(`Expected an escalation receipt, received ${first.error.code}`);
  expect(retry).toEqual(first);
  expect(await commerce.escalateDeliverySupportRequest({ ...customer, now: nextUpdateAt }, { requestReference })).toEqual(first);
  expect(await commerce.escalateDeliverySupportRequest({
    ...customer, now: new Date(escalatedAt.getTime() - 1),
  }, { requestReference })).toEqual({ ok: false, error: { code: 'conflict' } });
  supportCase.receipt = first.value;
});

Then('the request is routed to a person with authority to review the unresolved issue', async ({ commerceScenario }) => {
  const { commerce, fulfillment, requester, escalationReviewer, orderReference, requestReference } = caseFor(commerceScenario);
  const reviewer = { ...escalationReviewer, now: escalatedAt };
  const otherReviewer = { ...reviewer, principal: { ...reviewer.principal, id: fulfillment.principal.id } };
  expect(await commerce.getAssignedDeliverySupportEscalation(requester, { requestReference })).toEqual(forbidden);
  expect(await commerce.getAssignedDeliverySupportEscalation(otherReviewer, { requestReference })).toEqual(missing);
  expect(await commerce.getAssignedDeliverySupportEscalation(reviewer, { requestReference })).toEqual({
    ok: true, value: { requestReference, orderReference, status: 'escalated', message, escalatedAt, nextUpdateAt },
  });
});

Then('the customer receives the escalation status, plus next update expectation', async ({ commerceScenario }) => {
  const { commerce, receipt, requester, requestReference, orderReference } = caseFor(commerceScenario);
  expect(receipt).toEqual({ orderReference, requestReference, status: 'escalated', nextUpdateAt });
  expect(await commerce.getOwnDeliverySupportStatus({ ...requester, now: escalatedAt }, { requestReference })).toEqual({
    ok: true, value: { orderReference, requestReference, status: 'escalated', responseDueAt, nextUpdateAt },
  });
});
