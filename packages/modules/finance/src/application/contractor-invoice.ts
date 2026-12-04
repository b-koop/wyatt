import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { ContractorInvoice, CorrectContractorInvoiceInput, RecordContractorInvoicePaymentRejectionInput, ReturnContractorInvoiceInput, SubmitContractorInvoiceInput } from '../contracts.js';

export interface ContractorInvoiceRepository {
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
