import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { FinanceScenario } from '../../support/finance-scenario';
import { Given, When, Then } from '../../support/fixtures';

const scenarios = new WeakMap<FinanceScenario, Awaited<ReturnType<FinanceScenario['prepareDeliveryBillingAccounts']>> & { completionId: string }>();
const terms = 'Installation and acceptance testing at the agreed fixed price';
const evidenceReference = 'Signed customer acceptance report';
const accepted = { ok: true, value: true };
const notFound = { ok: false, error: { code: 'not_found' } };
const forbidden = { ok: false, error: { code: 'forbidden' } };

function accountsFor(scenario: FinanceScenario) {
  const accounts = scenarios.get(scenario);
  if (!accounts) throw new Error('Expected a recorded delivery completion');
  return accounts;
}

Given('an order has a recorded delivery or service completion', async ({ financeScenario }) => {
  const accounts = await financeScenario.prepareDeliveryBillingAccounts();
  const { finance, delivery, billing } = accounts;
  const completionId = randomUUID();
  const input = { completionId, orderReference: 'ORDER-17', terms, evidenceReference };
  expect(await finance.recordBillingCompletion(billing, input)).toEqual(forbidden);
  expect(await finance.recordBillingCompletion(delivery, input)).toEqual(accepted);
  expect(await finance.recordBillingCompletion(delivery, { ...input, terms: 'Changed terms' }))
    .toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await finance.getBillingCompletion(billing, { completionId })).toEqual(notFound);
  scenarios.set(financeScenario, { ...accounts, completionId });
});

When('the responsible team sends the completion for billing review', async ({ financeScenario }) => {
  const { finance, delivery, billing, completionId } = accountsFor(financeScenario);
  expect(await finance.handoffBillingCompletion(billing, { completionId })).toEqual(forbidden);
  expect(await finance.handoffBillingCompletion(delivery, { completionId: randomUUID() })).toEqual(notFound);
  expect(await finance.handoffBillingCompletion(delivery, { completionId })).toEqual(accepted);
  expect(await finance.handoffBillingCompletion({
    ...delivery, now: new Date(delivery.now.getTime() + 60_000),
  }, { completionId })).toEqual(accepted);
});

Then('the billing team can see the order terms, including completion evidence', async ({ financeScenario }) => {
  const { finance, delivery, billing, completionId } = accountsFor(financeScenario);
  expect(await finance.getBillingCompletion(delivery, { completionId })).toEqual(forbidden);
  expect(await finance.getBillingCompletion({
    ...billing, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, { completionId })).toEqual(notFound);
  expect(await finance.getBillingCompletion(billing, { completionId })).toMatchObject({
    ok: true, value: { completionId, orderReference: 'ORDER-17', terms, evidenceReference },
  });
});

Then('the completion remains distinguishable from an invoice or payment', async ({ financeScenario }) => {
  const { finance, delivery, billing, completionId } = accountsFor(financeScenario);
  expect(await finance.getBillingCompletion(billing, { completionId })).toEqual({
    ok: true, value: {
      kind: 'delivery_completion', status: 'pending_billing_review',
      completionId, orderReference: 'ORDER-17', terms, evidenceReference,
      submittedAt: delivery.now, submittedBy: delivery.principal.id,
    },
  });
});
