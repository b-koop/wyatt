import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { ReviewSupplierInvoiceInput } from '../contracts.js';
import type { SupplierInvoiceReviewRepository, SupplierInvoiceReviewSnapshot } from '../application/supplier-invoice-review.js';

export class PostgresSupplierInvoiceReviewRepository implements SupplierInvoiceReviewRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async record(context: ExecutionContext, input: ReviewSupplierInvoiceInput): Promise<SupplierInvoiceReviewSnapshot> {
    const id = randomUUID();
    const { purchaseOrderReference, ...sources } = input;
    await this.transaction.execute(sql`
      INSERT INTO procurement.supplier_invoice_reviews
        (organization_id, id, purchase_order_reference, sources, reviewed_by, reviewed_at)
      VALUES (${context.organizationId}::uuid, ${id}::uuid, ${purchaseOrderReference},
        ${JSON.stringify(sources)}::jsonb, ${context.principal.id}, ${context.now})
    `);
    return { ...input, id, reviewedAt: context.now };
  }

  async find(context: ExecutionContext, id: string): Promise<SupplierInvoiceReviewSnapshot | undefined> {
    const result = await this.transaction.execute<{
      purchaseOrderReference: string;
      sources: Omit<ReviewSupplierInvoiceInput, 'purchaseOrderReference'>;
      reviewedAt: string;
    }>(sql`
      SELECT purchase_order_reference AS "purchaseOrderReference", sources, reviewed_at AS "reviewedAt"
      FROM procurement.supplier_invoice_reviews
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${id}::uuid
    `);
    const row = result.rows[0];
    return row && { ...row.sources, purchaseOrderReference: row.purchaseOrderReference, id, reviewedAt: new Date(row.reviewedAt) };
  }
}
