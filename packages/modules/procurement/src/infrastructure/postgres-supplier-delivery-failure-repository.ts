import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { RecordSupplierDeliveryFailureInput, SupplierDeliveryFailure } from '../contracts.js';
import type { SupplierDeliveryFailureRepository } from '../application/supplier-delivery-failure.js';

export class PostgresSupplierDeliveryFailureRepository implements SupplierDeliveryFailureRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async record(context: ExecutionContext, input: RecordSupplierDeliveryFailureInput): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      INSERT INTO procurement.supplier_delivery_failures
        (organization_id, failure_reference, order_reference, supplier_id, agreed_delivery_date,
          operational_impact, supplier_response, recorded_by, recorded_at)
      SELECT orders.organization_id, ${input.failureReference}, orders.order_reference, suppliers.id, ${input.agreedDeliveryDate}::date,
        ${input.operationalImpact}, ${input.supplierResponse}, ${context.principal.id}, ${context.now}
      FROM procurement.purchase_orders_for_receiving orders
      JOIN procurement.supplier_proposals suppliers ON suppliers.organization_id = orders.organization_id
      WHERE orders.organization_id = ${context.organizationId}::uuid AND orders.order_reference = ${input.orderReference}
        AND suppliers.id = ${input.supplierId}::uuid
      ON CONFLICT DO NOTHING
      RETURNING failure_reference
    `);
    return result.rows.length > 0;
  }

  async find(context: ExecutionContext, reference: string): Promise<SupplierDeliveryFailure | undefined> {
    const result = await this.transaction.execute<
      Omit<SupplierDeliveryFailure, 'recoveryDecision' | 'recordedAt'> & { recordedAt: string }
    >(sql`
      SELECT failure_reference AS "failureReference", order_reference AS "orderReference", supplier_id AS "supplierId",
        to_char(agreed_delivery_date, 'YYYY-MM-DD') AS "agreedDeliveryDate", operational_impact AS "operationalImpact",
        supplier_response AS "supplierResponse", recorded_at AS "recordedAt"
      FROM procurement.supplier_delivery_failures
      WHERE organization_id = ${context.organizationId}::uuid AND failure_reference = ${reference}
    `);
    const row = result.rows[0];
    return row && { ...row, recoveryDecision: 'unresolved', recordedAt: new Date(row.recordedAt) };
  }
}
