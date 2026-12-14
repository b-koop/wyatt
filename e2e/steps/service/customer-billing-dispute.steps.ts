import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { FinanceScenario } from '../../support/finance-scenario';
import { Given, When, Then } from '../../support/fixtures';

const accounts = new WeakMap<FinanceScenario, Awaited<ReturnType<FinanceScenario['prepareCustomerBillingAccounts']>> & {
  invoiceReference: string;
  disputeReference: string;
  completionId: string;
}>();
const terms = 'One completed installation';
const evidenceReference = 'Customer-signed installation checklist';
const reason = 'The invoice includes an additional installation';
const amountMinor = 45_500;
const currency = 'USD';
const denied = { ok: false, error: { code: 'forbidden' } };
const missing = { ok: false, error: { code: 'not_found' } };

function disputeFor(scenario: FinanceScenario) {
  const dispute = accounts.get(scenario);
  if (!dispute) throw new Error('Expected a customer billing dispute');
  return dispute;
}

Given('a customer has received an invoice that the customer believes does not match the accepted order or recorded delivery', async ({ financeScenario }) => {
  const actors = await financeScenario.prepareCustomerBillingAccounts();
  const { billing, customer, delivery, finance } = actors;
  const completionId = randomUUID();
  const invoiceReference = 'INV-187';
  const disputeReference = randomUUID();
  const invoice = { completionId, invoiceReference, customerPrincipalId: customer.principal.id, amountMinor, currency };
  expect(await finance.recordIssuedCustomerInvoice(billing, invoice)).toEqual(missing);
  expect(await finance.recordBillingCompletion(delivery, { completionId, orderReference: 'ORD-187', terms, evidenceReference })).toEqual({ ok: true, value: true });
  expect(await finance.handoffBillingCompletion(delivery, { completionId })).toEqual({ ok: true, value: true });
  expect(await finance.recordIssuedCustomerInvoice(customer, invoice)).toEqual(denied);
  expect(await finance.recordIssuedCustomerInvoice(billing, invoice)).toEqual({ ok: true, value: true });
  expect(await finance.recordIssuedCustomerInvoice(billing, invoice)).toEqual({ ok: true, value: true });
  expect(await finance.recordIssuedCustomerInvoice(billing, { ...invoice, amountMinor: amountMinor + 1 }))
    .toEqual({ ok: false, error: { code: 'conflict' } });
  accounts.set(financeScenario, { ...actors, invoiceReference, disputeReference, completionId });
});

When('the customer submits a billing dispute with the invoice reference plus reason', async ({ financeScenario }) => {
  const { finance, customer, invoiceReference, disputeReference } = disputeFor(financeScenario);
  const otherCustomer = { ...customer, principal: { ...customer.principal, id: randomUUID() as ExecutionContext['principal']['id'] } };
  const input = { invoiceReference, disputeReference, reason };
  expect(await finance.submitCustomerBillingDispute(otherCustomer, input)).toEqual(missing);
  expect(await finance.submitCustomerBillingDispute(customer, { ...input, disputedAmountMinor: amountMinor + 1 }))
    .toEqual({ ok: false, error: { code: 'invalid_input' } });
  expect(await finance.submitCustomerBillingDispute(customer, input)).toEqual({
    ok: true, value: { disputeReference, disputedAmountMinor: amountMinor, currency },
  });
});

Then('the customer receives a reference, with confirmation of the disputed amount', async ({ financeScenario }) => {
  const { finance, customer, invoiceReference, disputeReference } = disputeFor(financeScenario);
  const input = { invoiceReference, disputeReference, reason };
  const later = { ...customer, now: new Date(customer.now.getTime() + 60_000) };
  expect(await finance.submitCustomerBillingDispute(later, input)).toEqual({
    ok: true, value: { disputeReference, disputedAmountMinor: amountMinor, currency },
  });
  expect(await finance.submitCustomerBillingDispute(later, { ...input, reason: 'A different reason' })).toEqual({
    ok: false, error: { code: 'conflict' },
  });
  const partialDisputeReference = randomUUID();
  expect(await finance.submitCustomerBillingDispute(customer, {
    ...input, disputeReference: partialDisputeReference, disputedAmountMinor: 5_000,
  })).toEqual({
    ok: true, value: { disputeReference: partialDisputeReference, disputedAmountMinor: 5_000, currency },
  });
});

Then('the billing team can review the invoice plus order terms, with delivery evidence', async ({ financeScenario }) => {
  const { finance, billing, customer, invoiceReference, disputeReference, completionId } = disputeFor(financeScenario);
  expect(await finance.getCustomerBillingDispute(customer, { disputeReference })).toEqual(denied);
  expect(await finance.getCustomerBillingDispute({
    ...billing, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, { disputeReference })).toEqual(missing);
  expect(await finance.getCustomerBillingDispute(billing, { disputeReference })).toEqual({
    ok: true, value: {
      disputeReference, reason, disputedAmountMinor: amountMinor, currency, submittedAt: customer.now,
      invoice: { invoiceReference, amountMinor },
      delivery: { completionId, orderReference: 'ORD-187', terms, evidenceReference },
    },
  });
});
