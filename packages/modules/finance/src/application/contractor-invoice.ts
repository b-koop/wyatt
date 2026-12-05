import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { ContractorInvoice, CorrectContractorInvoiceInput, RecordContractorInvoicePaymentRejectionInput, ReturnContractorInvoiceInput, SubmitContractorInvoiceInput } from '../contracts.js';

export type ContractorCommercialTermsSubject = { contractorPrincipalId: string; agreementReference: string };
export type RecordContractorCommercialTermsInput = ContractorCommercialTermsSubject & {
  rateMinor: number | null;
  paymentBasis: string | null;
};
type MissingCommercialTerm = 'rate' | 'payment_basis';
export type ContractorCommercialTermsReadiness = { missingTerms: readonly MissingCommercialTerm[] };

export type ContractorInvoiceReview = {
  invoice: ContractorInvoice;
  commercialTerms: { rateMinor: number | null; paymentBasis: string | null } | null;
};

export interface ContractorInvoiceRepository {
  findForReview(context: ExecutionContext, id: string): Promise<ContractorInvoiceReview | undefined>;
  recordCommercialTerms(context: ExecutionContext, input: RecordContractorCommercialTermsInput): Promise<boolean>;
  findCommercialTermsReadiness(context: ExecutionContext, input: ContractorCommercialTermsSubject): Promise<ContractorCommercialTermsReadiness | undefined>;
  lockCommercialTerms(context: ExecutionContext, input: ContractorCommercialTermsSubject): Promise<void>;
  submit(context: ExecutionContext, input: SubmitContractorInvoiceInput): Promise<ContractorInvoice | undefined>;
  returnForCorrection(context: ExecutionContext, input: ReturnContractorInvoiceInput): Promise<boolean>;
  correctOwn(context: ExecutionContext, input: CorrectContractorInvoiceInput): Promise<boolean>;
  approve(context: ExecutionContext, invoiceId: string): Promise<boolean>;
  recordPaymentRejection(context: ExecutionContext, input: RecordContractorInvoicePaymentRejectionInput): Promise<boolean>;
  findOwn(context: ExecutionContext, id: string): Promise<ContractorInvoice | undefined>;
}

function isInvoiceText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && !/[\u0000-\u001f\u007f]/.test(value);
}

export async function submitContractorInvoice(
  context: ExecutionContext,
  input: unknown,
  repository: ContractorInvoiceRepository,
): Promise<Result<ContractorInvoice>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('finance.invoice.submit.own')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object' || Array.isArray(input)) return err({ code: 'invalid_input' });

  const { invoiceReference, agreementReference, workDescription, amountMinor, currency } = input as Record<string, unknown>;
  if (
    !isInvoiceText(invoiceReference) || !isInvoiceText(agreementReference) || !isInvoiceText(workDescription) ||
    typeof amountMinor !== 'number' || !Number.isSafeInteger(amountMinor) || amountMinor <= 0 ||
    typeof currency !== 'string' || !/^[A-Z]{3}$/.test(currency)
  ) return err({ code: 'invalid_input' });

  const subject = { contractorPrincipalId: context.principal.id, agreementReference: agreementReference.trim() };
  await repository.lockCommercialTerms(context, subject);
  const readiness = await repository.findCommercialTermsReadiness(context, subject);
  if (readiness?.missingTerms.length) return err({ code: 'conflict', details: readiness });
  const invoice = await repository.submit(context, {
    invoiceReference: invoiceReference.trim(),
    agreementReference: agreementReference.trim(),
    workDescription: workDescription.trim(),
    amountMinor,
    currency,
  });
  return invoice ? ok(invoice) : err({ code: 'conflict' });
}

export async function getOwnContractorInvoice(
  context: ExecutionContext,
  input: unknown,
  repository: ContractorInvoiceRepository,
): Promise<Result<ContractorInvoice>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('finance.invoice.read.own')) {
    return err({ code: 'forbidden' });
  }
  const id = input && typeof input === 'object' && 'invoiceId' in input ? input.invoiceId : undefined;
  if (!isInvoiceId(id)) return err({ code: 'invalid_input' });
  const invoice = await repository.findOwn(context, id);
  return invoice ? ok(invoice) : err({ code: 'not_found' });
}

function isInvoiceId(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
}

export async function returnContractorInvoiceForCorrection(
  context: ExecutionContext,
  input: unknown,
  repository: ContractorInvoiceRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('finance.invoice.review')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { invoiceId, reason } = input as Record<string, unknown>;
  if (!isInvoiceId(invoiceId) || !isInvoiceText(reason)) return err({ code: 'invalid_input' });
  const recorded = await repository.returnForCorrection(context, { invoiceId, reason: reason.trim() });
  return recorded ? ok(true) : err({ code: 'conflict' });
}

export async function correctOwnContractorInvoice(
  context: ExecutionContext,
  input: unknown,
  repository: ContractorInvoiceRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('finance.invoice.submit.own')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { invoiceId, workDescription, amountMinor } = input as Record<string, unknown>;
  if (!isInvoiceId(invoiceId) || !isInvoiceText(workDescription) ||
      typeof amountMinor !== 'number' || !Number.isSafeInteger(amountMinor) || amountMinor <= 0) {
    return err({ code: 'invalid_input' });
  }
  const recorded = await repository.correctOwn(context, { invoiceId, workDescription: workDescription.trim(), amountMinor });
  return recorded ? ok(true) : err({ code: 'conflict' });
}

export async function approveContractorInvoice(
  context: ExecutionContext,
  input: unknown,
  repository: ContractorInvoiceRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('finance.invoice.review')) {
    return err({ code: 'forbidden' });
  }
  const invoiceId = input && typeof input === 'object' && 'invoiceId' in input ? input.invoiceId : undefined;
  if (!isInvoiceId(invoiceId)) return err({ code: 'invalid_input' });
  const recorded = await repository.approve(context, invoiceId);
  return recorded ? ok(true) : err({ code: 'conflict' });
}

export async function recordContractorInvoicePaymentRejection(
  context: ExecutionContext,
  input: unknown,
  repository: ContractorInvoiceRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('finance.invoice.payment.record')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { invoiceId, nextAction } = input as Record<string, unknown>;
  if (!isInvoiceId(invoiceId) || (nextAction !== undefined && !isInvoiceText(nextAction))) {
    return err({ code: 'invalid_input' });
  }
  const recorded = await repository.recordPaymentRejection(context, { invoiceId, nextAction: nextAction?.trim() });
  return recorded ? ok(true) : err({ code: 'conflict' });
}

function canManageCommercialTerms(context: ExecutionContext) {
  return context.principal.kind === 'user' && context.principal.permissions.includes('finance.contractor_commercial_terms.manage');
}

function commercialTermsSubject(input: unknown): ContractorCommercialTermsSubject | undefined {
  if (!input || typeof input !== 'object') return undefined;
  const { contractorPrincipalId, agreementReference } = input as Record<string, unknown>;
  if (!isInvoiceText(contractorPrincipalId) || !isInvoiceText(agreementReference)
      || contractorPrincipalId.length > 200 || agreementReference.length > 200) return undefined;
  return { contractorPrincipalId: contractorPrincipalId.trim(), agreementReference: agreementReference.trim() };
}

export async function recordContractorCommercialTerms(context: ExecutionContext, input: unknown, repository: ContractorInvoiceRepository) {
  if (!canManageCommercialTerms(context)) return err({ code: 'forbidden' });
  const subject = commercialTermsSubject(input);
  if (!subject) return err({ code: 'invalid_input' });
  const { rateMinor, paymentBasis } = input as Record<string, unknown>;
  if ((rateMinor !== null && (typeof rateMinor !== 'number' || !Number.isSafeInteger(rateMinor) || rateMinor < 0))
      || (paymentBasis !== null && (!isInvoiceText(paymentBasis) || paymentBasis.length > 1000))) {
    return err({ code: 'invalid_input' });
  }
  await repository.lockCommercialTerms(context, subject);
  return await repository.recordCommercialTerms(context, { ...subject, rateMinor, paymentBasis: paymentBasis?.trim() ?? null })
    ? ok(true as const) : err({ code: 'conflict' });
}

export async function getContractorCommercialTermsReadiness(context: ExecutionContext, input: unknown, repository: ContractorInvoiceRepository) {
  if (!canManageCommercialTerms(context)) return err({ code: 'forbidden' });
  const subject = commercialTermsSubject(input);
  if (!subject) return err({ code: 'invalid_input' });
  const readiness = await repository.findCommercialTermsReadiness(context, subject);
  return readiness ? ok(readiness) : err({ code: 'not_found' });
}

export async function getContractorInvoiceForReview(context: ExecutionContext, input: unknown, repository: ContractorInvoiceRepository) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('finance.invoice.review')) {
    return err({ code: 'forbidden' });
  }
  const id = input && typeof input === 'object' && 'invoiceId' in input ? input.invoiceId : undefined;
  if (!isInvoiceId(id)) return err({ code: 'invalid_input' });
  const review = await repository.findForReview(context, id);
  return review ? ok(review) : err({ code: 'not_found' });
}
