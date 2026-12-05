import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { DeliveredGoodsInvoice, SubmitDeliveredGoodsInvoiceInput } from '../contracts.js';

export interface DeliveredGoodsInvoiceRepository {
  submit(context: ExecutionContext, input: SubmitDeliveredGoodsInvoiceInput): Promise<string | undefined>;
  find(context: ExecutionContext, id: string): Promise<DeliveredGoodsInvoice | undefined>;
}

function isReference(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && !/[\u0000-\u001f\u007f]/.test(value);
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

export async function submitDeliveredGoodsInvoice(
  context: ExecutionContext,
  input: unknown,
  repository: DeliveredGoodsInvoiceRepository,
): Promise<Result<string>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('procurement.delivered_goods_invoice.submit.own')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { orderReference, receiptReference, invoiceReference, invoicedQuantity, amountMinor, currency } = input as Record<string, unknown>;
  if (!isReference(orderReference) || !isReference(receiptReference) || !isReference(invoiceReference) ||
      !isPositiveInteger(invoicedQuantity) || !isPositiveInteger(amountMinor) ||
      typeof currency !== 'string' || !/^[A-Z]{3}$/.test(currency)) return err({ code: 'invalid_input' });
  const invoiceId = await repository.submit(context, {
    orderReference: orderReference.trim(), receiptReference: receiptReference.trim(), invoiceReference: invoiceReference.trim(),
    invoicedQuantity, amountMinor, currency,
  });
  return invoiceId ? ok(invoiceId) : err({ code: 'conflict' });
}

export async function getDeliveredGoodsInvoiceForReview(
  context: ExecutionContext,
  input: unknown,
  repository: DeliveredGoodsInvoiceRepository,
): Promise<Result<DeliveredGoodsInvoice>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('procurement.delivered_goods_invoice.review')) {
    return err({ code: 'forbidden' });
  }
  const invoiceId = input && typeof input === 'object' && 'invoiceId' in input ? input.invoiceId : undefined;
  if (typeof invoiceId !== 'string' || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(invoiceId)) return err({ code: 'invalid_input' });
  const invoice = await repository.find(context, invoiceId);
  return invoice ? ok(invoice) : err({ code: 'not_found' });
}
