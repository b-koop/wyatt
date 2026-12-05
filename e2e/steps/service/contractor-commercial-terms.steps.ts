import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const agreementReference = 'Engagement 707';
const invoice = { agreementReference, invoiceReference: 'Invoice 707', workDescription: 'Prepare the delivery report', amountMinor: 25000, currency: 'USD' };
const readiness = { missingTerms: ['rate', 'payment_basis'] };
type Fixture = Awaited<ReturnType<WorkforceScenario['prepareContractorCommercialTermsAccounts']>>;
const engagements = new WeakMap<WorkforceScenario, Fixture>();

function engagementFor(scenario: WorkforceScenario) {
  const engagement = engagements.get(scenario);
  if (!engagement) throw new Error('Expected a contractor engagement with incomplete commercial terms');
  return engagement;
}

Given('the agreed payment terms do not define a rate or payment basis', async ({ workforceScenario }) => {
  const { finance, administrator, contractor } = await workforceScenario.prepareContractorCommercialTermsAccounts();
  const manager = { ...administrator, principal: { ...administrator.principal, permissions: ['finance.contractor_commercial_terms.manage'] } };
  const submitter = { ...contractor, principal: { ...contractor.principal, permissions: ['finance.invoice.submit.own'] } };
  const input = { contractorPrincipalId: contractor.principal.id, agreementReference, rateMinor: null, paymentBasis: null };
  expect(await finance.recordContractorCommercialTerms(submitter, input)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await finance.recordContractorCommercialTerms(manager, input)).toEqual({ ok: true, value: true });
  engagements.set(workforceScenario, { finance, administrator: manager, contractor: submitter });
});

When('the contractor attempts to submit work for payment', async ({ workforceScenario }) => {
  const { finance, contractor } = engagementFor(workforceScenario);
  expect(await finance.submitContractorInvoice(contractor, invoice)).toEqual({
    ok: false, error: { code: 'conflict', details: readiness },
  });
});

Then('the parties can identify which terms need agreement before payment processing', async ({ workforceScenario }) => {
  const { finance, administrator, contractor } = engagementFor(workforceScenario);
  const input = { contractorPrincipalId: contractor.principal.id, agreementReference };
  expect(await finance.getContractorCommercialTermsReadiness(administrator, input)).toEqual({ ok: true, value: readiness });
  expect(await finance.getContractorCommercialTermsReadiness({
    ...administrator, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, input)).toEqual({ ok: false, error: { code: 'not_found' } });
  const now = new Date(administrator.now.getTime() + 1000);
  expect(await finance.recordContractorCommercialTerms({ ...administrator, now }, { ...input, rateMinor: 25000, paymentBasis: null }))
    .toEqual({ ok: true, value: true });
  expect(await finance.submitContractorInvoice({ ...contractor, now }, invoice)).toEqual({
    ok: false, error: { code: 'conflict', details: { missingTerms: ['payment_basis'] } },
  });
  const resolvedAt = new Date(now.getTime() + 1000);
  expect(await finance.recordContractorCommercialTerms({ ...administrator, now: resolvedAt }, {
    ...input, rateMinor: 25000, paymentBasis: 'Upon acceptance of the delivery report',
  })).toEqual({ ok: true, value: true });
  expect(await finance.submitContractorInvoice({ ...contractor, now: resolvedAt }, invoice))
    .toMatchObject({ ok: true, value: { status: 'pending_review' } });
});
