import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { ApproveSupplierInvoiceInput, RecordSupplierInvoiceAccountingInput, SupplierInvoiceAccounting } from '../contracts.js';

export interface SupplierInvoiceAccountingRepository {
  recordApproval(context: ExecutionContext, input: ApproveSupplierInvoiceInput): Promise<string | undefined>;
  recordAccounting(context: ExecutionContext, input: RecordSupplierInvoiceAccountingInput): Promise<boolean>;
  findAccounting(context: ExecutionContext, invoiceId: string): Promise<SupplierInvoiceAccounting | undefined>;
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && !/[\u0000-\u001f\u007f]/.test(value);
}

function isInvoiceId(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
}

export async function recordSupplierInvoiceApproval(
  context: ExecutionContext,
  input: unknown,
  repository: SupplierInvoiceAccountingRepository,
): Promise<Result<string>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('finance.supplier_invoice.approval.record')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { invoiceReference, supplierReference, reviewReference } = input as Record<string, unknown>;
  if (!isText(invoiceReference) || !isText(supplierReference) || !isText(reviewReference)) return err({ code: 'invalid_input' });
  const id = await repository.recordApproval(context, {
    invoiceReference: invoiceReference.trim(),
    supplierReference: supplierReference.trim(),
    reviewReference: reviewReference.trim(),
  });
  return id ? ok(id) : err({ code: 'conflict' });
}

export async function recordSupplierInvoiceAccounting(
  context: ExecutionContext,
  input: unknown,
  repository: SupplierInvoiceAccountingRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('finance.supplier_invoice.accounting.record')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { invoiceId, accountCode } = input as Record<string, unknown>;
  if (!isInvoiceId(invoiceId) || !isText(accountCode)) return err({ code: 'invalid_input' });
  const recorded = await repository.recordAccounting(context, { invoiceId, accountCode: accountCode.trim() });
  return recorded ? ok(true) : err({ code: 'conflict' });
}

export async function getSupplierInvoiceAccounting(
  context: ExecutionContext,
  input: unknown,
  repository: SupplierInvoiceAccountingRepository,
): Promise<Result<SupplierInvoiceAccounting>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('finance.supplier_invoice.accounting.read')) {
    return err({ code: 'forbidden' });
  }
  const invoiceId = input && typeof input === 'object' && 'invoiceId' in input ? input.invoiceId : undefined;
  if (!isInvoiceId(invoiceId)) return err({ code: 'invalid_input' });
  const invoice = await repository.findAccounting(context, invoiceId);
  return invoice ? ok(invoice) : err({ code: 'not_found' });
}
