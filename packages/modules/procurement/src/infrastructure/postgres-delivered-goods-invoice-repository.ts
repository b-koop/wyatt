import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { DeliveredGoodsInvoice, SubmitDeliveredGoodsInvoiceInput } from '../contracts.js';
import type { DeliveredGoodsInvoiceRepository } from '../application/delivered-goods-invoice.js';

export class PostgresDeliveredGoodsInvoiceRepository implements DeliveredGoodsInvoiceRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async submit(context: ExecutionContext, input: SubmitDeliveredGoodsInvoiceInput): Promise<string | undefined> {
    // Serialize invoice allocations before checking the remaining accepted units.
    await this.transaction.execute(sql`
      SELECT pg_advisory_xact_lock(hashtextextended(
        jsonb_build_array('procurement_receipt_invoices', ${context.organizationId}::uuid::text, ${input.receiptReference}::text)::text, 0
      ))
    `);
    const id = randomUUID();
    const result = await this.transaction.execute(sql`
      INSERT INTO procurement.delivered_goods_invoices
        (organization_id, id, supplier_principal_id, receipt_reference, invoice_reference,
          invoiced_quantity, amount_minor, currency, submitted_at)
      SELECT receipt.organization_id, ${id}::uuid, assigned.supplier_principal_id, receipt.receipt_reference,
        ${input.invoiceReference}, ${input.invoicedQuantity}::bigint, ${input.amountMinor}::bigint, ${input.currency}, ${context.now}
      FROM procurement.goods_receipts receipt
      JOIN procurement.supplier_orders assigned
        ON assigned.organization_id = receipt.organization_id AND assigned.order_reference = receipt.order_reference
      WHERE receipt.organization_id = ${context.organizationId}::uuid AND receipt.receipt_reference = ${input.receiptReference}
        AND receipt.order_reference = ${input.orderReference} AND assigned.supplier_principal_id = ${context.principal.id}
        AND receipt.accepted_quantity >= ${input.invoicedQuantity}::bigint + (
          SELECT COALESCE(SUM(previous.invoiced_quantity), 0)
          FROM procurement.delivered_goods_invoices previous
          WHERE previous.organization_id = receipt.organization_id AND previous.receipt_reference = receipt.receipt_reference
        )
      ON CONFLICT DO NOTHING
      RETURNING id
    `);
    return result.rows.length ? id : undefined;
  }

  async find(context: ExecutionContext, id: string): Promise<DeliveredGoodsInvoice | undefined> {
    const result = await this.transaction.execute<
      Omit<DeliveredGoodsInvoice, 'status' | 'submittedAt' | 'acceptedReceiptQuantity' | 'orderedQuantity' | 'invoicedQuantity' | 'amountMinor'>
      & { submittedAt: string; acceptedReceiptQuantity: string; orderedQuantity: string; invoicedQuantity: string; amountMinor: string }
    >(sql`
      SELECT invoice.id, invoice.receipt_reference AS "receiptReference", invoice.invoice_reference AS "invoiceReference",
        receipt.order_reference AS "orderReference", receipt.accepted_quantity::text AS "acceptedReceiptQuantity",
        orders.ordered_quantity::text AS "orderedQuantity", invoice.invoiced_quantity::text AS "invoicedQuantity",
        invoice.amount_minor::text AS "amountMinor", invoice.currency, invoice.submitted_at AS "submittedAt"
      FROM procurement.delivered_goods_invoices invoice
      JOIN procurement.goods_receipts receipt
        ON receipt.organization_id = invoice.organization_id AND receipt.receipt_reference = invoice.receipt_reference
      JOIN procurement.purchase_orders_for_receiving orders
        ON orders.organization_id = receipt.organization_id AND orders.order_reference = receipt.order_reference
      WHERE invoice.organization_id = ${context.organizationId}::uuid AND invoice.id = ${id}::uuid
    `);
    const row = result.rows[0];
    if (!row) return undefined;
    return {
      ...row,
      status: 'pending_review',
      acceptedReceiptQuantity: Number(row.acceptedReceiptQuantity),
      orderedQuantity: Number(row.orderedQuantity),
      invoicedQuantity: Number(row.invoicedQuantity),
      amountMinor: Number(row.amountMinor),
      submittedAt: new Date(row.submittedAt),
    };
  }
}
