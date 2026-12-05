import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  ConfirmCustomerOrderInput, ConfirmedCustomerOrder, CustomerOrdersRepository, PublishOrderOfferInput,
} from '../application/customer-orders.ts';

type OrderRow = Omit<ConfirmedCustomerOrder, 'status' | 'unitPriceMinor'> & {
  offerId: string;
  customerPrincipalId: string;
  unitPriceMinor: string;
};

function receipt(row: OrderRow): ConfirmedCustomerOrder {
  return {
    orderReference: row.orderReference, status: 'confirmed', product: row.product, quantity: row.quantity,
    unitPriceMinor: Number(row.unitPriceMinor), currency: row.currency, deliveryDate: row.deliveryDate,
  };
}

export class PostgresCustomerOrdersRepository implements CustomerOrdersRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async publish(context: ExecutionContext, input: PublishOrderOfferInput) {
    const result = await this.transaction.execute(sql`
      INSERT INTO commerce.order_offers
        (organization_id, id, product, available_quantity, unit_price_minor, currency, delivery_date, published_at, published_by)
      VALUES (${context.organizationId}, ${input.offerId}, ${input.product}, ${input.availableQuantity}, ${input.unitPriceMinor},
        ${input.currency}, ${input.deliveryDate}, ${context.now}, ${context.principal.id})
      ON CONFLICT (organization_id, id) DO NOTHING
      RETURNING id
    `);
    return result.rows.length > 0;
  }

  async confirm(context: ExecutionContext, input: ConfirmCustomerOrderInput): ReturnType<CustomerOrdersRepository['confirm']> {
    const offerKey = sql`organization_id = ${context.organizationId} AND id = ${input.offerId}`;
    const offers = await this.transaction.execute<{ availableQuantity: number; deliveryDate: string }>(sql`
      SELECT available_quantity AS "availableQuantity", to_char(delivery_date, 'YYYY-MM-DD') AS "deliveryDate"
      FROM commerce.order_offers
      WHERE ${offerKey} AND published_at <= ${context.now}
      FOR NO KEY UPDATE
    `);
    const offer = offers.rows[0];
    if (!offer) return { code: 'not_found' };

    const existing = await this.findOrder(context, input.orderReference);
    if (existing) {
      if (existing.offerId === input.offerId && existing.customerPrincipalId === input.customerPrincipalId
        && existing.quantity === input.quantity) {
        return { order: receipt(existing) };
      }
      return { code: 'conflict' };
    }

    const today = context.now.toISOString().slice(0, 10);
    if (offer.availableQuantity < input.quantity || offer.deliveryDate < today) return { code: 'insufficient_supply' };

    const inserted = await this.transaction.execute(sql`
      INSERT INTO commerce.confirmed_orders
        (organization_id, id, offer_id, customer_principal_id, quantity, confirmed_at, confirmed_by)
      VALUES (${context.organizationId}, ${input.orderReference}, ${input.offerId}, ${input.customerPrincipalId},
        ${input.quantity}, ${context.now}, ${context.principal.id})
      ON CONFLICT (organization_id, id) DO NOTHING
      RETURNING id
    `);
    if (!inserted.rows.length) return { code: 'conflict' };

    await this.transaction.execute(sql`
      UPDATE commerce.order_offers SET available_quantity = available_quantity - ${input.quantity}
      WHERE ${offerKey}
    `);
    const confirmed = await this.findOrder(context, input.orderReference);
    if (!confirmed) throw new Error('Expected a confirmed order in its originating transaction');
    return { order: receipt(confirmed) };
  }

  async read(context: ExecutionContext, orderReference: string, audience: 'customer' | 'fulfillment') {
    const customerId = audience === 'customer' ? context.principal.id : undefined;
    const order = await this.findOrder(context, orderReference, customerId);
    if (order) return receipt(order);
  }

  private async findOrder(context: ExecutionContext, orderReference: string, customerId?: string) {
    const result = await this.transaction.execute<OrderRow>(sql`
      SELECT accepted.id AS "orderReference", accepted.offer_id AS "offerId",
        accepted.customer_principal_id AS "customerPrincipalId", accepted.quantity,
        offer.product, offer.unit_price_minor AS "unitPriceMinor", offer.currency, to_char(offer.delivery_date, 'YYYY-MM-DD') AS "deliveryDate"
      FROM commerce.confirmed_orders accepted
      JOIN commerce.order_offers offer
        ON (offer.organization_id, offer.id) = (accepted.organization_id, accepted.offer_id)
      WHERE accepted.organization_id = ${context.organizationId} AND accepted.id = ${orderReference}
        AND accepted.confirmed_at <= ${context.now}
        ${customerId === undefined ? sql`` : sql`AND accepted.customer_principal_id = ${customerId}`}
    `);
    return result.rows[0];
  }
}
