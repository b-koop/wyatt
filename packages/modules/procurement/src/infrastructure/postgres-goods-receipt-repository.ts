import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { ClearReceivingSafetyHoldInput, PlaceReceivingSafetyHoldInput, ReceivingSafetyHold, ReceivingSafetyHoldKey, GoodsReceipt, ReceivingOrderStatus, RecordGoodsReceiptInput, RegisterReceivingOrderInput, ReportStockCountDiscrepancyInput, StockCountDiscrepancy } from '../contracts.js';
import type { GoodsReceiptRepository } from '../application/goods-receipt.js';

const receivedStockQuantity = sql`(
  SELECT COALESCE(SUM(stock.accepted_quantity), 0)
  FROM procurement.goods_receipts stock
  JOIN procurement.purchase_orders_for_receiving stock_order
    ON stock_order.organization_id = stock.organization_id AND stock_order.order_reference = stock.order_reference
  WHERE stock_order.organization_id = orders.organization_id AND stock_order.item_reference = orders.item_reference
)`;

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

  private async lockReceivingOrder(context: ExecutionContext, orderReference: string): Promise<void> {
    // Serialize receipt acceptance and safety hold changes for the same order.
    await this.transaction.execute(sql`
      SELECT pg_advisory_xact_lock(hashtextextended(
        jsonb_build_array('procurement_receiving', ${context.organizationId}::uuid::text, ${orderReference}::text)::text, 0
      ))
    `);
  }

  async recordReceipt(context: ExecutionContext, input: RecordGoodsReceiptInput): Promise<boolean> {
    await this.lockReceivingOrder(context, input.orderReference);
    const result = await this.transaction.execute(sql`
      INSERT INTO procurement.goods_receipts
        (organization_id, order_reference, receipt_reference, accepted_quantity, disputed_quantity, received_by, received_at)
      SELECT orders.organization_id, orders.order_reference, ${input.receiptReference}, ${input.acceptedQuantity}::bigint,
        ${input.disputedQuantity ?? 0}::bigint, ${context.principal.id}, ${context.now}
      FROM procurement.purchase_orders_for_receiving orders
      WHERE orders.organization_id = ${context.organizationId}::uuid AND orders.order_reference = ${input.orderReference}
        AND NOT EXISTS (
          SELECT 1 FROM procurement.receiving_safety_holds holds
          WHERE holds.organization_id = orders.organization_id AND holds.order_reference = orders.order_reference
            AND holds.cleared_at IS NULL
        )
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

  async placeSafetyHold(context: ExecutionContext, input: PlaceReceivingSafetyHoldInput): Promise<boolean> {
    await this.lockReceivingOrder(context, input.orderReference);
    const result = await this.transaction.execute(sql`
      INSERT INTO procurement.receiving_safety_holds
        (organization_id, order_reference, hold_reference, hazard, procedure_reference, reported_by, reported_at)
      SELECT organization_id, order_reference, ${input.holdReference}, ${input.hazard},
        ${input.procedureReference}, ${context.principal.id}, ${context.now}
      FROM procurement.purchase_orders_for_receiving
      WHERE organization_id = ${context.organizationId}::uuid AND order_reference = ${input.orderReference}
      ON CONFLICT DO NOTHING
      RETURNING hold_reference
    `);
    return result.rows.length > 0;
  }

  async clearSafetyHold(context: ExecutionContext, input: ClearReceivingSafetyHoldInput): Promise<boolean> {
    await this.lockReceivingOrder(context, input.orderReference);
    const result = await this.transaction.execute(sql`
      UPDATE procurement.receiving_safety_holds
      SET clearance_reference = ${input.clearanceReference}, cleared_by = ${context.principal.id}, cleared_at = ${context.now}
      WHERE organization_id = ${context.organizationId}::uuid AND order_reference = ${input.orderReference}
        AND hold_reference = ${input.holdReference} AND cleared_at IS NULL
      RETURNING hold_reference
    `);
    return result.rows.length > 0;
  }

  async findSafetyHold(context: ExecutionContext, input: ReceivingSafetyHoldKey): Promise<ReceivingSafetyHold | undefined> {
    const result = await this.transaction.execute<{
      hazard: string; procedureReference: string; reportedAt: string; clearanceReference: string | null; clearedAt: string | null;
    }>(sql`
      SELECT hazard, procedure_reference AS "procedureReference", reported_at AS "reportedAt",
        clearance_reference AS "clearanceReference", cleared_at AS "clearedAt"
      FROM procurement.receiving_safety_holds
      WHERE organization_id = ${context.organizationId}::uuid AND order_reference = ${input.orderReference}
        AND hold_reference = ${input.holdReference}
    `);
    const row = result.rows[0];
    if (!row) return undefined;
    const { hazard, procedureReference, reportedAt, clearanceReference, clearedAt } = row;
    return {
      ...input, hazard, procedureReference, reportedAt: new Date(reportedAt),
      ...(clearanceReference && clearedAt ? { clearance: { clearanceReference, clearedAt: new Date(clearedAt) } } : {}),
    };
  }

  async reportStockCount(context: ExecutionContext, input: ReportStockCountDiscrepancyInput): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      WITH recorded_balance AS (
        SELECT orders.organization_id, orders.order_reference, ${receivedStockQuantity} AS quantity
        FROM procurement.purchase_orders_for_receiving orders
        WHERE orders.organization_id = ${context.organizationId}::uuid AND orders.order_reference = ${input.orderReference}
      )
      INSERT INTO procurement.stock_count_discrepancies
        (organization_id, order_reference, count_reference, counted_quantity, recorded_stock_quantity, reported_by, reported_at)
      SELECT organization_id, order_reference, ${input.countReference}, ${input.countedQuantity}::bigint,
        quantity, ${context.principal.id}, ${context.now}
      FROM recorded_balance
      WHERE quantity <> ${input.countedQuantity}::bigint
      ON CONFLICT DO NOTHING
      RETURNING count_reference
    `);
    return result.rows.length > 0;
  }

  async findStockCount(context: ExecutionContext, countReference: string): Promise<StockCountDiscrepancy | undefined> {
    const result = await this.transaction.execute<
      Omit<StockCountDiscrepancy, 'status' | 'countedQuantity' | 'reportedAt'> & { countedQuantity: string; reportedAt: string }
    >(sql`
      SELECT count.count_reference AS "countReference", count.order_reference AS "orderReference",
        orders.item_reference AS "itemReference", count.counted_quantity::text AS "countedQuantity",
        count.recorded_stock_quantity::text AS "recordedStockQuantity",
        (count.recorded_stock_quantity - count.counted_quantity)::text AS difference,
        count.reported_at AS "reportedAt"
      FROM procurement.stock_count_discrepancies count
      JOIN procurement.purchase_orders_for_receiving orders
        ON orders.organization_id = count.organization_id AND orders.order_reference = count.order_reference
      WHERE count.organization_id = ${context.organizationId}::uuid AND count.count_reference = ${countReference}
    `);
    const row = result.rows[0];
    return row && {
      ...row, status: 'pending_investigation', countedQuantity: Number(row.countedQuantity), reportedAt: new Date(row.reportedAt),
    };
  }

  async findOrderStatus(context: ExecutionContext, orderReference: string): Promise<ReceivingOrderStatus | undefined> {
    const result = await this.transaction.execute<{
      itemReference: string;
      orderedQuantity: string;
      receivedStockQuantity: string;
      receipts: (Omit<GoodsReceipt, 'receivedAt'> & { receivedAt: string })[];
    }>(sql`
      SELECT orders.item_reference AS "itemReference", orders.ordered_quantity::text AS "orderedQuantity",
        ${receivedStockQuantity}::text AS "receivedStockQuantity",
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
