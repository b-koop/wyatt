import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  ConfirmCustomerOrderInput, ConfirmedCustomerOrder, CustomerOrder, CustomerOrderChangeReview, CustomerOrdersRepository,
  FailedDeliveryAttempt, FailedDeliveryAttemptInput, OrderCapacityReview, PublishOrderOfferInput,
  ReportOrderCapacityConstraintInput, RequestCustomerOrderChangeInput,
} from '../application/customer-orders.ts';

type OrderRow = Omit<ConfirmedCustomerOrder, 'status' | 'unitPriceMinor'> & {
  offerId: string;
  customerPrincipalId: string;
  unitPriceMinor: string;
  currentStatus: CustomerOrder['status'];
};

function receipt(row: OrderRow): ConfirmedCustomerOrder {
  return {
    orderReference: row.orderReference, status: 'confirmed', product: row.product, quantity: row.quantity,
    unitPriceMinor: Number(row.unitPriceMinor), currency: row.currency, deliveryDate: row.deliveryDate,
  };
}

function currentOrder(row: OrderRow): CustomerOrder {
  return { ...receipt(row), status: row.currentStatus };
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

  async reportCapacityConstraint(
    context: ExecutionContext, input: ReportOrderCapacityConstraintInput,
  ): ReturnType<CustomerOrdersRepository['reportCapacityConstraint']> {
    const proposedDate = input.proposedDeliveryDate ?? null;
    const result = await this.transaction.execute(sql`
      INSERT INTO commerce.order_capacity_constraints
        (organization_id, order_id, reason, proposed_delivery_date, reported_at, reported_by)
      SELECT organization_id, id, ${input.reason}, ${proposedDate}::date, ${context.now}, ${context.principal.id}
      FROM commerce.confirmed_orders
      WHERE organization_id = ${context.organizationId} AND id = ${input.orderReference} AND confirmed_at <= ${context.now}
      ON CONFLICT (organization_id, order_id) DO NOTHING
      RETURNING order_id
    `);
    if (result.rows.length) return 'recorded';

    const existing = await this.transaction.execute<{ matches: boolean }>(sql`
      SELECT (reason = ${input.reason} AND proposed_delivery_date IS NOT DISTINCT FROM ${proposedDate}::date
        AND reported_at <= ${context.now}) AS matches
      FROM commerce.order_capacity_constraints
      WHERE organization_id = ${context.organizationId} AND order_id = ${input.orderReference}
    `);
    const report = existing.rows[0];
    if (!report) return 'not_found';
    return report.matches ? 'recorded' : 'conflict';
  }

  async readCapacityReview(context: ExecutionContext, orderReference: string): Promise<OrderCapacityReview | undefined> {
    const result = await this.transaction.execute<Omit<OrderCapacityReview, 'status' | 'reportedAt'> & { reportedAt: string | Date }>(sql`
      SELECT accepted.id AS "orderReference", constraint_report.reason,
        to_char(constraint_report.proposed_delivery_date, 'YYYY-MM-DD') AS "proposedDeliveryDate",
        to_char(offer.delivery_date, 'YYYY-MM-DD') AS "agreedDeliveryDate", constraint_report.reported_at AS "reportedAt"
      FROM commerce.confirmed_orders accepted
      JOIN commerce.order_capacity_constraints constraint_report
        ON (constraint_report.organization_id, constraint_report.order_id) = (accepted.organization_id, accepted.id)
      JOIN commerce.order_offers offer
        ON (offer.organization_id, offer.id) = (accepted.organization_id, accepted.offer_id)
      WHERE accepted.organization_id = ${context.organizationId} AND accepted.id = ${orderReference}
        AND accepted.confirmed_by = ${context.principal.id} AND constraint_report.reported_at <= ${context.now}
    `);
    const row = result.rows[0];
    if (row) return { ...row, status: 'pending_customer_review', reportedAt: new Date(row.reportedAt) };
  }

  async startFulfillment(context: ExecutionContext, orderReference: string) {
    const inserted = await this.transaction.execute(sql`
      INSERT INTO commerce.order_fulfillment_starts (organization_id, order_id, started_at, started_by)
      SELECT organization_id, id, ${context.now}, ${context.principal.id}
      FROM commerce.confirmed_orders
      WHERE organization_id = ${context.organizationId} AND id = ${orderReference} AND confirmed_at <= ${context.now}
      ON CONFLICT (organization_id, order_id) DO NOTHING
      RETURNING order_id
    `);
    if (inserted.rows.length) return true;
    const existing = await this.transaction.execute(sql`
      SELECT 1 FROM commerce.order_fulfillment_starts
      WHERE organization_id = ${context.organizationId} AND order_id = ${orderReference} AND started_at <= ${context.now}
    `);
    return existing.rows.length > 0;
  }

  async recordFailedAttempt(
    context: ExecutionContext, input: FailedDeliveryAttemptInput,
  ): ReturnType<CustomerOrdersRepository['recordFailedAttempt']> {
    const inserted = await this.transaction.execute(sql`
      INSERT INTO commerce.failed_delivery_attempts
        (organization_id, id, order_id, reason, next_action, reported_at, reported_by)
      SELECT organization_id, ${input.attemptReference}, id, ${input.reason}, ${input.nextAction}, ${context.now}, ${context.principal.id}
      FROM commerce.confirmed_orders
      WHERE organization_id = ${context.organizationId} AND id = ${input.orderReference} AND confirmed_at <= ${context.now}
      ON CONFLICT (organization_id, id) DO NOTHING
      RETURNING id
    `);
    if (inserted.rows.length) return 'recorded';

    const existing = await this.transaction.execute<{ matches: boolean }>(sql`
      SELECT (order_id = ${input.orderReference} AND reason = ${input.reason} AND next_action = ${input.nextAction}
        AND reported_at <= ${context.now}) AS matches
      FROM commerce.failed_delivery_attempts
      WHERE organization_id = ${context.organizationId} AND id = ${input.attemptReference}
    `);
    const attempt = existing.rows[0];
    if (!attempt) return 'not_found';
    return attempt.matches ? 'recorded' : 'conflict';
  }

  async readFailedAttempt(context: ExecutionContext, attemptReference: string): Promise<FailedDeliveryAttempt | undefined> {
    const result = await this.transaction.execute<FailedDeliveryAttemptInput & { reportedAt: string | Date }>(sql`
      SELECT id AS "attemptReference", order_id AS "orderReference", reason, next_action AS "nextAction", reported_at AS "reportedAt"
      FROM commerce.failed_delivery_attempts
      WHERE organization_id = ${context.organizationId} AND id = ${attemptReference} AND reported_at <= ${context.now}
    `);
    const row = result.rows[0];
    if (row) return { ...row, reportedAt: new Date(row.reportedAt) };
  }

  async requestChange(
    context: ExecutionContext, input: RequestCustomerOrderChangeInput,
  ): ReturnType<CustomerOrdersRepository['requestChange']> {
    const quantity = input.requestedQuantity ?? null;
    const deliveryDate = input.requestedDeliveryDate ?? null;
    const inserted = await this.transaction.execute(sql`
      INSERT INTO commerce.customer_order_change_requests
        (organization_id, id, order_id, requested_quantity, requested_delivery_date, requested_at, requested_by)
      SELECT organization_id, ${input.requestReference}, id, ${quantity}::integer, ${deliveryDate}::date, ${context.now}, ${context.principal.id}
      FROM commerce.confirmed_orders
      WHERE organization_id = ${context.organizationId} AND id = ${input.orderReference}
        AND customer_principal_id = ${context.principal.id} AND confirmed_at <= ${context.now}
      ON CONFLICT (organization_id, id) DO NOTHING
      RETURNING id
    `);
    if (inserted.rows.length) return 'recorded';

    const existing = await this.transaction.execute<{ matches: boolean }>(sql`
      SELECT (order_id = ${input.orderReference} AND requested_quantity IS NOT DISTINCT FROM ${quantity}::integer
        AND requested_delivery_date IS NOT DISTINCT FROM ${deliveryDate}::date AND requested_at <= ${context.now}) AS matches
      FROM commerce.customer_order_change_requests
      WHERE organization_id = ${context.organizationId} AND id = ${input.requestReference} AND requested_by = ${context.principal.id}
    `);
    const request = existing.rows[0];
    if (!request) return 'not_found';
    return request.matches ? 'recorded' : 'conflict';
  }

  async readChangeForReview(context: ExecutionContext, requestReference: string): Promise<CustomerOrderChangeReview | undefined> {
    const result = await this.transaction.execute<
      Omit<CustomerOrderChangeReview, 'status' | 'requestedAt' | 'acceptedOrder'> & { requestedAt: string | Date }
    >(sql`
      SELECT change_request.id AS "requestReference", accepted.id AS "orderReference",
        change_request.requested_quantity AS "requestedQuantity",
        to_char(change_request.requested_delivery_date, 'YYYY-MM-DD') AS "requestedDeliveryDate",
        change_request.requested_at AS "requestedAt"
      FROM commerce.customer_order_change_requests change_request
      JOIN commerce.confirmed_orders accepted
        ON (accepted.organization_id, accepted.id) = (change_request.organization_id, change_request.order_id)
      WHERE change_request.organization_id = ${context.organizationId} AND change_request.id = ${requestReference}
        AND change_request.requested_at <= ${context.now} AND accepted.confirmed_by = ${context.principal.id}
    `);
    const request = result.rows[0];
    if (!request) return undefined;
    const order = await this.findOrder(context, request.orderReference);
    if (order) return {
      ...request, status: 'pending_review', requestedAt: new Date(request.requestedAt), acceptedOrder: currentOrder(order),
    };
  }

  async read(context: ExecutionContext, orderReference: string, audience: 'customer' | 'fulfillment') {
    const customerId = audience === 'customer' ? context.principal.id : undefined;
    const order = await this.findOrder(context, orderReference, customerId);
    if (order) return currentOrder(order);
  }

  private async findOrder(context: ExecutionContext, orderReference: string, customerId?: string) {
    const result = await this.transaction.execute<OrderRow>(sql`
      SELECT accepted.id AS "orderReference", accepted.offer_id AS "offerId",
        accepted.customer_principal_id AS "customerPrincipalId", accepted.quantity,
        CASE
          WHEN EXISTS (
            SELECT 1 FROM commerce.failed_delivery_attempts failure
            WHERE (failure.organization_id, failure.order_id) = (accepted.organization_id, accepted.id)
              AND failure.reported_at <= ${context.now}
          ) THEN 'delivery_failed'
          WHEN started.order_id IS NOT NULL THEN 'fulfillment_started'
          ELSE 'confirmed'
        END AS "currentStatus",
        offer.product, offer.unit_price_minor AS "unitPriceMinor", offer.currency, to_char(offer.delivery_date, 'YYYY-MM-DD') AS "deliveryDate"
      FROM commerce.confirmed_orders accepted
      JOIN commerce.order_offers offer
        ON (offer.organization_id, offer.id) = (accepted.organization_id, accepted.offer_id)
      LEFT JOIN commerce.order_fulfillment_starts started
        ON (started.organization_id, started.order_id) = (accepted.organization_id, accepted.id)
        AND started.started_at <= ${context.now}
      WHERE accepted.organization_id = ${context.organizationId} AND accepted.id = ${orderReference}
        AND accepted.confirmed_at <= ${context.now}
        ${customerId === undefined ? sql`` : sql`AND accepted.customer_principal_id = ${customerId}`}
    `);
    return result.rows[0];
  }
}
