import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { AssignOrderToSupplierInput, ConfirmSupplierOrderInput, ReportSupplierOrderDelayInput, SupplierOrder } from '../contracts.js';
import type { SupplierOrderRepository } from '../application/supplier-order.js';

export class PostgresSupplierOrderRepository implements SupplierOrderRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async assign(context: ExecutionContext, input: AssignOrderToSupplierInput): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      INSERT INTO procurement.supplier_orders
        (organization_id, order_reference, supplier_principal_id, assigned_by, assigned_at)
      SELECT organization_id, order_reference, ${input.supplierPrincipalId}, ${context.principal.id}, ${context.now}
      FROM procurement.purchase_orders_for_receiving
      WHERE organization_id = ${context.organizationId}::uuid AND order_reference = ${input.orderReference}
      ON CONFLICT DO NOTHING
      RETURNING order_reference
    `);
    return result.rows.length > 0;
  }

  async confirm(context: ExecutionContext, input: ConfirmSupplierOrderInput): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      UPDATE procurement.supplier_orders
      SET delivery_date = ${input.deliveryDate}::date, confirmed_at = ${context.now}
      WHERE organization_id = ${context.organizationId}::uuid AND order_reference = ${input.orderReference}
        AND supplier_principal_id = ${context.principal.id} AND confirmed_at IS NULL AND assigned_at <= ${context.now}
      RETURNING order_reference
    `);
    return result.rows.length > 0;
  }

  async reportDelay(context: ExecutionContext, input: ReportSupplierOrderDelayInput): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      INSERT INTO procurement.supplier_order_delays (organization_id, order_reference, revised_delivery_date, reported_at)
      SELECT organization_id, order_reference, ${input.revisedDeliveryDate}::date, ${context.now}
      FROM procurement.supplier_orders
      WHERE organization_id = ${context.organizationId}::uuid AND order_reference = ${input.orderReference}
        AND supplier_principal_id = ${context.principal.id} AND confirmed_at <= ${context.now}
        AND delivery_date < ${input.revisedDeliveryDate}::date
      ON CONFLICT DO NOTHING
      RETURNING order_reference
    `);
    return result.rows.length > 0;
  }

  async find(context: ExecutionContext, orderReference: string, assignedSupplierOnly: boolean): Promise<SupplierOrder | undefined> {
    const result = await this.transaction.execute<{
      itemReference: string; orderedQuantity: string; deliveryDate: string | null; confirmedAt: string | null;
      deliveryDelays: { revisedDeliveryDate: string; reportedAt: string }[];
    }>(sql`
      SELECT orders.item_reference AS "itemReference", orders.ordered_quantity::text AS "orderedQuantity",
        to_char(supplier.delivery_date, 'YYYY-MM-DD') AS "deliveryDate", supplier.confirmed_at AS "confirmedAt",
        (
          SELECT COALESCE(jsonb_agg(jsonb_build_object(
            'revisedDeliveryDate', to_char(delay.revised_delivery_date, 'YYYY-MM-DD'), 'reportedAt', delay.reported_at
          ) ORDER BY delay.reported_at, delay.revised_delivery_date), '[]'::jsonb)
          FROM procurement.supplier_order_delays delay
          WHERE delay.organization_id = supplier.organization_id AND delay.order_reference = supplier.order_reference
        ) AS "deliveryDelays"
      FROM procurement.supplier_orders supplier
      JOIN procurement.purchase_orders_for_receiving orders
        ON orders.organization_id = supplier.organization_id AND orders.order_reference = supplier.order_reference
      WHERE supplier.organization_id = ${context.organizationId}::uuid AND supplier.order_reference = ${orderReference}
        ${assignedSupplierOnly ? sql`AND supplier.supplier_principal_id = ${context.principal.id}` : sql``}
    `);
    const row = result.rows[0];
    if (!row) return undefined;
    const { itemReference, orderedQuantity, deliveryDate, confirmedAt, deliveryDelays } = row;
    return {
      orderReference, itemReference, orderedQuantity: Number(orderedQuantity),
      ...(deliveryDelays.length ? {
        deliveryDelays: deliveryDelays.map(delay => ({ ...delay, reportedAt: new Date(delay.reportedAt) })),
      } : {}),
      ...(deliveryDate && confirmedAt ? { confirmation: { deliveryDate, confirmedAt: new Date(confirmedAt) } } : {}),
    };
  }
}
