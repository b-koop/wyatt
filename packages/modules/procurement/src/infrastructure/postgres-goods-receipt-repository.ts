import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { GoodsReceipt, ReceivingOrderStatus, RecordGoodsReceiptInput, RegisterReceivingOrderInput } from '../contracts.js';
import type { GoodsReceiptRepository } from '../application/goods-receipt.js';

export class PostgresGoodsReceiptRepository implements GoodsReceiptRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async registerOrder(context: ExecutionContext, input: RegisterReceivingOrderInput): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      INSERT INTO procurement.purchase_orders_for_receiving (organization_id, order_reference, item_reference, ordered_quantity)
      VALUES (${context.organizationId}::uuid, ${input.orderReference}, ${input.itemReference}, ${input.orderedQuantity}::bigint)
      ON CONFLICT DO NOTHING
      RETURNING order_reference
    `);
    return result.rows.length > 0;
  }

  async recordReceipt(context: ExecutionContext, input: RecordGoodsReceiptInput): Promise<boolean> {
    // Serialize receipts for the same order before checking its outstanding quantity.
    await this.transaction.execute(sql`
      SELECT pg_advisory_xact_lock(hashtextextended(
        jsonb_build_array('procurement_receiving', ${context.organizationId}::uuid::text, ${input.orderReference}::text)::text, 0
      ))
    `);
    const result = await this.transaction.execute(sql`
      INSERT INTO procurement.goods_receipts
        (organization_id, order_reference, receipt_reference, accepted_quantity, disputed_quantity, received_by, received_at)
      SELECT orders.organization_id, orders.order_reference, ${input.receiptReference}, ${input.acceptedQuantity}::bigint,
        ${input.disputedQuantity ?? 0}::bigint, ${context.principal.id}, ${context.now}
      FROM procurement.purchase_orders_for_receiving orders
      WHERE orders.organization_id = ${context.organizationId}::uuid AND orders.order_reference = ${input.orderReference}
        AND orders.ordered_quantity >= ${input.acceptedQuantity + (input.disputedQuantity ?? 0)}::bigint + (
          SELECT COALESCE(SUM(receipts.accepted_quantity), 0)
          FROM procurement.goods_receipts receipts
          WHERE receipts.organization_id = orders.organization_id AND receipts.order_reference = orders.order_reference
        )
      ON CONFLICT DO NOTHING
      RETURNING receipt_reference
    `);
    return result.rows.length > 0;
  }

  async findOrderStatus(context: ExecutionContext, orderReference: string): Promise<ReceivingOrderStatus | undefined> {
    const result = await this.transaction.execute<{
      itemReference: string;
      orderedQuantity: string;
      receivedStockQuantity: string;
      receipts: (Omit<GoodsReceipt, 'receivedAt'> & { receivedAt: string })[];
    }>(sql`
      SELECT orders.item_reference AS "itemReference", orders.ordered_quantity::text AS "orderedQuantity",
        (
          SELECT COALESCE(SUM(stock.accepted_quantity), 0)::text
          FROM procurement.goods_receipts stock
          JOIN procurement.purchase_orders_for_receiving stock_order
            ON stock_order.organization_id = stock.organization_id AND stock_order.order_reference = stock.order_reference
          WHERE stock_order.organization_id = orders.organization_id AND stock_order.item_reference = orders.item_reference
        ) AS "receivedStockQuantity",
        COALESCE(jsonb_agg(jsonb_build_object(
          'orderReference', receipts.order_reference, 'receiptReference', receipts.receipt_reference,
          'acceptedQuantity', receipts.accepted_quantity, 'receivedAt', receipts.received_at
        ) || CASE WHEN receipts.disputed_quantity > 0
          THEN jsonb_build_object('disputedQuantity', receipts.disputed_quantity) ELSE '{}'::jsonb END ORDER BY receipts.received_at, receipts.receipt_reference)
          FILTER (WHERE receipts.receipt_reference IS NOT NULL), '[]'::jsonb) AS receipts
      FROM procurement.purchase_orders_for_receiving orders
      LEFT JOIN procurement.goods_receipts receipts
        ON receipts.organization_id = orders.organization_id AND receipts.order_reference = orders.order_reference
      WHERE orders.organization_id = ${context.organizationId}::uuid AND orders.order_reference = ${orderReference}
      GROUP BY orders.organization_id, orders.order_reference
    `);
    const row = result.rows[0];
    if (!row) return undefined;
    const orderedQuantity = Number(row.orderedQuantity);
    const receipts = row.receipts.map(receipt => ({ ...receipt, receivedAt: new Date(receipt.receivedAt) }));
    return {
      orderReference, itemReference: row.itemReference, orderedQuantity, receipts,
      outstandingQuantity: orderedQuantity - receipts.reduce((total, receipt) => total + receipt.acceptedQuantity, 0),
      receivedStockQuantity: row.receivedStockQuantity,
    };
  }
}
