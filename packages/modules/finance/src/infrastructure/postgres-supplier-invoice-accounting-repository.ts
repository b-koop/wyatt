import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { ApproveSupplierInvoiceInput, RecordSupplierInvoiceAccountingInput, SupplierInvoiceAccounting } from '../contracts.js';
import type { SupplierInvoiceAccountingRepository } from '../application/supplier-invoice-accounting.js';

export class PostgresSupplierInvoiceAccountingRepository implements SupplierInvoiceAccountingRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async recordApproval(context: ExecutionContext, input: ApproveSupplierInvoiceInput): Promise<string | undefined> {
    const id = randomUUID();
    const result = await this.transaction.execute(sql`
      INSERT INTO finance.approved_supplier_invoices
        (organization_id, id, invoice_reference, supplier_reference, review_reference, approved_by, approved_at)
      VALUES (${context.organizationId}::uuid, ${id}::uuid, ${input.invoiceReference}, ${input.supplierReference},
        ${input.reviewReference}, ${context.principal.id}, ${context.now})
      ON CONFLICT DO NOTHING
      RETURNING id
    `);
    return result.rows.length ? id : undefined;
  }

  async recordAccounting(context: ExecutionContext, input: RecordSupplierInvoiceAccountingInput): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      INSERT INTO finance.supplier_invoice_accounting (organization_id, invoice_id, account_code, recorded_by, recorded_at)
      SELECT organization_id, id, ${input.accountCode}, ${context.principal.id}, ${context.now}
      FROM finance.approved_supplier_invoices
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.invoiceId}::uuid
      ON CONFLICT DO NOTHING
      RETURNING invoice_id
    `);
    return result.rows.length > 0;
  }

  async findAccounting(context: ExecutionContext, invoiceId: string): Promise<SupplierInvoiceAccounting | undefined> {
    const result = await this.transaction.execute<Pick<ApproveSupplierInvoiceInput, keyof ApproveSupplierInvoiceInput> & { accountCode: string | null; recordedAt: string | null }>(sql`
      SELECT invoice.invoice_reference AS "invoiceReference", invoice.supplier_reference AS "supplierReference",
        invoice.review_reference AS "reviewReference", accounting.account_code AS "accountCode",
        accounting.recorded_at AS "recordedAt"
      FROM finance.approved_supplier_invoices invoice
      LEFT JOIN finance.supplier_invoice_accounting accounting
        ON accounting.organization_id = invoice.organization_id AND accounting.invoice_id = invoice.id
      WHERE invoice.organization_id = ${context.organizationId}::uuid AND invoice.id = ${invoiceId}::uuid
    `);
    const row = result.rows[0];
    if (!row) return undefined;
    const { accountCode, recordedAt, ...invoice } = row;
    return {
      ...invoice,
      invoiceId,
      status: 'approved',
      ...(accountCode && recordedAt ? { accounting: { accountCode, recordedAt: new Date(recordedAt) } } : {}),
    };
  }
}
