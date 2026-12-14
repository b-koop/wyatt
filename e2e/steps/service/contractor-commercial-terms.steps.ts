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

const agreedTerms = { rateMinor: 25000, paymentBasis: 'Fixed price on acceptance of the delivery report' };
const submittedInvoiceIds = new WeakMap<WorkforceScenario, string>();

async function prepareContractorInvoiceTerms(workforceScenario: WorkforceScenario) {
  const { finance, administrator, contractor } = await workforceScenario.prepareContractorCommercialTermsAccounts();
  const payer = {
    ...administrator,
    principal: { ...administrator.principal, permissions: ['finance.contractor_commercial_terms.manage', 'finance.invoice.review'] },
  };
  expect(await finance.recordContractorCommercialTerms(payer, {
    contractorPrincipalId: contractor.principal.id, agreementReference, ...agreedTerms,
  })).toEqual({ ok: true, value: true });
  const submitter = { ...contractor, principal: { ...contractor.principal, permissions: ['finance.invoice.submit.own'] } };
  engagements.set(workforceScenario, { finance, administrator: payer, contractor: submitter });
}

Given('a contractor agreement requires an invoice for completed work', async ({ workforceScenario }) => {
  await prepareContractorInvoiceTerms(workforceScenario);
});

When('the contractor submits an invoice under the agreement', async ({ workforceScenario }) => {
  const { finance, contractor } = engagementFor(workforceScenario);
  const claim = await finance.submitContractorInvoice(contractor, { ...invoice, amountMinor: 26000 });
  if (!claim.ok) throw new Error('Expected the contractor invoice to enter review');
  expect(claim.value).toMatchObject({ agreementReference, amountMinor: 26000, status: 'pending_review' });
  submittedInvoiceIds.set(workforceScenario, claim.value.id);
});

Then('the payer can review the claimed amount against the agreed terms', async ({ workforceScenario }) => {
  const { finance, administrator, contractor } = engagementFor(workforceScenario);
  const invoiceId = submittedInvoiceIds.get(workforceScenario);
  if (!invoiceId) throw new Error('Expected a submitted invoice identifier');
  const later = { ...administrator, now: new Date(administrator.now.getTime() + 1000) };
  expect(await finance.recordContractorCommercialTerms(later, {
    contractorPrincipalId: contractor.principal.id, agreementReference, ...agreedTerms, rateMinor: 27000,
  })).toEqual({ ok: true, value: true });
  expect(await finance.getContractorInvoiceForReview(later, { invoiceId })).toMatchObject({
    ok: true,
    value: { invoice: { ...invoice, id: invoiceId, amountMinor: 26000, status: 'pending_review' }, commercialTerms: agreedTerms },
  });
  expect(await finance.getContractorInvoiceForReview(contractor, { invoiceId })).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await finance.getContractorInvoiceForReview({
    ...later, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, { invoiceId })).toEqual({ ok: false, error: { code: 'not_found' } });
});

Given('a submitted contractor invoice has no unresolved discrepancy', async ({ workforceScenario }) => {
  await prepareContractorInvoiceTerms(workforceScenario);
  const { finance, administrator, contractor } = engagementFor(workforceScenario);
  const claim = await finance.submitContractorInvoice(contractor, invoice);
  if (!claim.ok) throw new Error('Expected a submitted contractor invoice');
  const invoiceId = claim.value.id;
  submittedInvoiceIds.set(workforceScenario, invoiceId);
  expect(await finance.getContractorInvoiceForReview(administrator, { invoiceId })).toEqual({
    ok: true, value: {
      invoice: { ...invoice, id: invoiceId, status: 'pending_review', receivedAt: contractor.now },
      commercialTerms: agreedTerms,
    },
  });
});

When('an authorized payer approves the invoice', async ({ workforceScenario }) => {
  const { finance, administrator, contractor } = engagementFor(workforceScenario);
  const invoiceId = submittedInvoiceIds.get(workforceScenario);
  if (!invoiceId) throw new Error('Expected a submitted invoice identifier');
  expect(await finance.approveContractorInvoice(contractor, { invoiceId })).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await finance.approveContractorInvoice({
    ...contractor, principal: { ...contractor.principal, permissions: ['finance.invoice.review'] },
  }, { invoiceId })).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await finance.approveContractorInvoice(administrator, { invoiceId })).toEqual({ ok: true, value: true });
});

Then('invoice approval is distinguishable from payment transfer or receipt', async ({ workforceScenario }) => {
  const { finance, administrator, contractor } = engagementFor(workforceScenario);
  const invoiceId = submittedInvoiceIds.get(workforceScenario);
  if (!invoiceId) throw new Error('Expected an approved invoice identifier');
  const approvedInvoice = { ...invoice, id: invoiceId, status: 'approved', receivedAt: contractor.now };
  expect(await finance.getContractorInvoiceForReview(administrator, { invoiceId })).toEqual({
    ok: true, value: { invoice: approvedInvoice, commercialTerms: agreedTerms },
  });
  const recorder = {
    ...administrator, now: new Date(administrator.now.getTime() + 1000),
    principal: { ...administrator.principal, permissions: ['finance.invoice.payment.record'] },
  };
  expect(await finance.recordContractorInvoicePaymentRejection(recorder, { invoiceId })).toEqual({ ok: true, value: true });
  expect(await finance.getContractorInvoiceForReview({ ...administrator, now: recorder.now }, { invoiceId })).toEqual({
    ok: true, value: {
      invoice: { ...approvedInvoice, payment: { status: 'rejected', recordedAt: recorder.now } },
      commercialTerms: agreedTerms,
    },
  });
});

const discrepancy = 'The claimed amount exceeds the fixed price. Please confirm the correct amount.';

Given('a payer identifies a discrepancy in a contractor invoice', async ({ workforceScenario }) => {
  await prepareContractorInvoiceTerms(workforceScenario);
  const { finance, administrator, contractor } = engagementFor(workforceScenario);
  const claim = await finance.submitContractorInvoice(contractor, { ...invoice, amountMinor: 26000 });
  if (!claim.ok) throw new Error('Expected a submitted contractor invoice');
  const invoiceId = claim.value.id;
  submittedInvoiceIds.set(workforceScenario, invoiceId);
  expect(await finance.getContractorInvoiceForReview(administrator, { invoiceId })).toMatchObject({
    ok: true, value: { invoice: { amountMinor: 26000, status: 'pending_review' }, commercialTerms: agreedTerms },
  });
});

When('the payer asks the contractor to clarify the discrepancy', async ({ workforceScenario }) => {
  const { finance, administrator } = engagementFor(workforceScenario);
  const invoiceId = submittedInvoiceIds.get(workforceScenario);
  if (!invoiceId) throw new Error('Expected a submitted invoice identifier');
  expect(await finance.returnContractorInvoiceForCorrection(administrator, { invoiceId, reason: discrepancy }))
    .toEqual({ ok: true, value: true });
});

Then('the invoice remains distinguishable as disputed until the parties resolve it', async ({ workforceScenario }) => {
  const { finance, administrator, contractor } = engagementFor(workforceScenario);
  const invoiceId = submittedInvoiceIds.get(workforceScenario);
  if (!invoiceId) throw new Error('Expected a disputed invoice identifier');
  const owner = {
    ...contractor, principal: { ...contractor.principal, permissions: ['finance.invoice.read.own', 'finance.invoice.submit.own'] },
  };
  const returnDecision = { reason: discrepancy, decidedAt: administrator.now };
  expect(await finance.getOwnContractorInvoice(owner, { invoiceId })).toMatchObject({
    ok: true, value: { amountMinor: 26000, status: 'returned_for_correction', priorDecision: returnDecision },
  });
  expect(await finance.approveContractorInvoice(administrator, { invoiceId })).toEqual({ ok: false, error: { code: 'conflict' } });

  const correction = { invoiceId, amountMinor: agreedTerms.rateMinor, workDescription: invoice.workDescription };
  expect(await finance.correctOwnContractorInvoice({
    ...owner, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, correction)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await finance.correctOwnContractorInvoice(owner, correction)).toEqual({ ok: true, value: true });
  expect(await finance.getContractorInvoiceForReview(administrator, { invoiceId })).toMatchObject({
    ok: true, value: { invoice: {
      amountMinor: agreedTerms.rateMinor, status: 'corrected_pending_review', priorDecision: returnDecision,
    }, commercialTerms: agreedTerms },
  });

  expect(await finance.approveContractorInvoice(administrator, { invoiceId })).toEqual({ ok: true, value: true });
  expect(await finance.getOwnContractorInvoice(owner, { invoiceId })).toMatchObject({
    ok: true, value: { amountMinor: agreedTerms.rateMinor, status: 'approved', priorDecision: returnDecision },
  });
});
