import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { ReviewSupplierInvoiceInput, SupplierInvoiceLine, SupplierInvoiceReview } from '../contracts.js';

export type SupplierInvoiceReviewSnapshot = ReviewSupplierInvoiceInput & {
  readonly id: string;
  readonly reviewedAt: Date;
};

export interface SupplierInvoiceReviewRepository {
  record(context: ExecutionContext, input: ReviewSupplierInvoiceInput): Promise<SupplierInvoiceReviewSnapshot>;
  find(context: ExecutionContext, id: string): Promise<SupplierInvoiceReviewSnapshot | undefined>;
}

function readLine(value: unknown): SupplierInvoiceLine | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const { quantity, unitPriceMinor } = value as Record<string, unknown>;
  if (typeof quantity !== 'number' || !Number.isSafeInteger(quantity) || quantity < 0 ||
      typeof unitPriceMinor !== 'number' || !Number.isSafeInteger(unitPriceMinor) || unitPriceMinor < 0) return undefined;
  return { quantity, unitPriceMinor };
}

function compare(snapshot: SupplierInvoiceReviewSnapshot): SupplierInvoiceReview {
  const mismatches: SupplierInvoiceReview['mismatches'][number][] = [];
  for (const source of ['order', 'receipt'] as const) {
    for (const field of ['quantity', 'unitPriceMinor'] as const) {
      const expected = snapshot[source][field];
      const invoiced = snapshot.invoice[field];
      if (expected !== invoiced) mismatches.push({ source, field, expected, invoiced });
    }
  }
  return { ...snapshot, mismatches, status: mismatches.length ? 'requires_review' : 'matched', paymentApproved: false };
}

export async function reviewSupplierInvoice(
  context: ExecutionContext,
  input: unknown,
  repository: SupplierInvoiceReviewRepository,
): Promise<Result<SupplierInvoiceReview>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('procurement.supplier_invoice.review')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { purchaseOrderReference, currency, order, receipt, invoice } = input as Record<string, unknown>;
  if (typeof purchaseOrderReference !== 'string' || !purchaseOrderReference.trim() ||
      /[\u0000-\u001f\u007f]/.test(purchaseOrderReference) ||
      typeof currency !== 'string' || !/^[A-Z]{3}$/.test(currency)) return err({ code: 'invalid_input' });
  const orderLine = readLine(order);
  const receiptLine = readLine(receipt);
  const invoiceLine = readLine(invoice);
  if (!orderLine?.quantity || !receiptLine || !invoiceLine?.quantity) return err({ code: 'invalid_input' });
  const saved = await repository.record(context, {
    purchaseOrderReference: purchaseOrderReference.trim(), currency, order: orderLine, receipt: receiptLine, invoice: invoiceLine,
  });
  return ok(compare(saved));
}

export async function getSupplierInvoiceReview(
  context: ExecutionContext,
  input: unknown,
  repository: SupplierInvoiceReviewRepository,
): Promise<Result<SupplierInvoiceReview>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('procurement.supplier_invoice.review')) {
    return err({ code: 'forbidden' });
  }
  const id = input && typeof input === 'object' && 'reviewId' in input ? input.reviewId : undefined;
  if (typeof id !== 'string' || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) return err({ code: 'invalid_input' });
  const review = await repository.find(context, id);
  return review ? ok(compare(review)) : err({ code: 'not_found' });
}
