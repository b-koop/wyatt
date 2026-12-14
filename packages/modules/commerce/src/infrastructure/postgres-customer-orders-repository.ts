import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  AppliedCustomerOrderChange, CheckOrderAvailabilityInput, ConfirmCustomerOrderInput, ConfirmedCustomerOrder, CustomerOrder, CustomerOrderChangeReview, CustomerOrdersRepository,
  FailedDeliveryAttempt, FailedDeliveryAttemptInput, OrderCapacityReview, PublishOrderOfferInput,
  ReportOrderCapacityConstraintInput, RequestCustomerOrderChangeInput,
} from '../application/customer-orders.ts';

type OrderRow = Omit<ConfirmedCustomerOrder, 'status' | 'unitPriceMinor'> & {
  offerId: string;
  customerPrincipalId: string;
  unitPriceMinor: string;
  currentStatus: CustomerOrder['status'];
  revisedQuantity: number | null;
  revisedDeliveryDate: string | null;
};

function receipt(row: OrderRow): ConfirmedCustomerOrder {
  return {
    orderReference: row.orderReference, status: 'confirmed', product: row.product, quantity: row.quantity,
    unitPriceMinor: Number(row.unitPriceMinor), currency: row.currency, deliveryDate: row.deliveryDate,
  };
}

function currentOrder(row: OrderRow): CustomerOrder {
  return {
    ...receipt(row), quantity: row.revisedQuantity ?? row.quantity, deliveryDate: row.revisedDeliveryDate ?? row.deliveryDate,
    status: row.currentStatus,
  };
}

export class PostgresCustomerOrdersRepository implements CustomerOrdersRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async publish(context: ExecutionContext, input: PublishOrderOfferInput) {
    const result = await this.transaction.execute(sql`
      INSERT INTO commerce.order_offers
        (organization_id, id, product, description, available_quantity, unit_price_minor, currency, delivery_date, published_at, published_by)
      VALUES (${context.organizationId}, ${input.offerId}, ${input.product}, ${input.description ?? null}, ${input.availableQuantity}, ${input.unitPriceMinor},
        ${input.currency}, ${input.deliveryDate}, ${context.now}, ${context.principal.id})
      ON CONFLICT (organization_id, id) DO NOTHING
      RETURNING id
    `);
    return result.rows.length > 0;
  }

  async readAvailability(context: ExecutionContext, input: CheckOrderAvailabilityInput): ReturnType<CustomerOrdersRepository['readAvailability']> {
    const today = context.now.toISOString().slice(0, 10);
    const result = await this.transaction.execute<{
      availableQuantity: number;
      deliveryDate: string;
      alternative: { offerId: string; product: string; unitPriceMinor: string; currency: string; deliveryDate: string } | null;
    }>(sql`
      SELECT selected.available_quantity AS "availableQuantity", to_char(selected.delivery_date, 'YYYY-MM-DD') AS "deliveryDate",
        CASE WHEN candidate.id IS NOT NULL THEN jsonb_build_object(
          'offerId', candidate.id, 'product', candidate.product, 'currency', candidate.currency,
          'unitPriceMinor', candidate.unit_price_minor::text, 'deliveryDate', to_char(candidate.delivery_date, 'YYYY-MM-DD')
        ) END AS alternative
      FROM commerce.order_offers selected
      LEFT JOIN LATERAL (
        SELECT id, product, currency, unit_price_minor, delivery_date
        FROM commerce.order_offers
        WHERE organization_id = selected.organization_id AND id <> selected.id
          AND product = selected.product AND currency = selected.currency AND available_quantity >= ${input.quantity}
          AND delivery_date >= greatest(${today}::date, ${input.requestedDeliveryDate}::date) AND published_at <= ${context.now}
        ORDER BY delivery_date, id LIMIT 1
      ) candidate ON true
      WHERE selected.organization_id = ${context.organizationId} AND selected.id = ${input.offerId}
        AND selected.published_at <= ${context.now}
    `);
    const row = result.rows[0];
    if (!row) return undefined;
    const option = row.alternative;
    return {
      availableQuantity: row.availableQuantity, deliveryDate: row.deliveryDate,
      alternative: option ? { ...option, unitPriceMinor: Number(option.unitPriceMinor), status: 'option' } : null,
    };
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
      Omit<CustomerOrderChangeReview, 'requestedAt' | 'acceptedOrder'> & { requestedAt: string | Date }
    >(sql`
      SELECT change_request.id AS "requestReference", accepted.id AS "orderReference",
        change_request.requested_quantity AS "requestedQuantity",
        to_char(change_request.requested_delivery_date, 'YYYY-MM-DD') AS "requestedDeliveryDate",
        change_request.requested_at AS "requestedAt",
        CASE WHEN applied.request_id IS NOT NULL THEN 'applied'
             WHEN approval.request_id IS NOT NULL THEN 'approved'
             ELSE 'pending_review' END AS status
      FROM commerce.customer_order_change_requests change_request
      JOIN commerce.confirmed_orders accepted
        ON (accepted.organization_id, accepted.id) = (change_request.organization_id, change_request.order_id)
      LEFT JOIN commerce.customer_order_change_approvals approval
        ON (approval.organization_id, approval.request_id) = (change_request.organization_id, change_request.id)
        AND approval.approved_at <= ${context.now}
      LEFT JOIN commerce.applied_customer_order_changes applied
        ON (applied.organization_id, applied.request_id) = (change_request.organization_id, change_request.id)
        AND applied.applied_at <= ${context.now}
      WHERE change_request.organization_id = ${context.organizationId} AND change_request.id = ${requestReference}
        AND change_request.requested_at <= ${context.now} AND accepted.confirmed_by = ${context.principal.id}
    `);
    const request = result.rows[0];
    if (!request) return undefined;
    const order = await this.findOrder(context, request.orderReference);
    if (order) return {
      ...request, requestedAt: new Date(request.requestedAt), acceptedOrder: currentOrder(order),
    };
  }

  async approveChange(context: ExecutionContext, requestReference: string) {
    const inserted = await this.transaction.execute(sql`
      INSERT INTO commerce.customer_order_change_approvals (organization_id, request_id, approved_at, approved_by)
      SELECT request.organization_id, request.id, ${context.now}, ${context.principal.id}
      FROM commerce.customer_order_change_requests request
      JOIN commerce.confirmed_orders accepted
        ON (accepted.organization_id, accepted.id) = (request.organization_id, request.order_id)
      WHERE request.organization_id = ${context.organizationId} AND request.id = ${requestReference}
        AND request.requested_at <= ${context.now} AND accepted.confirmed_by = ${context.principal.id}
      ON CONFLICT (organization_id, request_id) DO NOTHING
      RETURNING request_id
    `);
    if (inserted.rows.length) return true;
    const existing = await this.transaction.execute(sql`
      SELECT 1 FROM commerce.customer_order_change_approvals
      WHERE organization_id = ${context.organizationId} AND request_id = ${requestReference}
        AND approved_by = ${context.principal.id} AND approved_at <= ${context.now}
    `);
    return existing.rows.length > 0;
  }

  async applyChange(context: ExecutionContext, requestReference: string): ReturnType<CustomerOrdersRepository['applyChange']> {
    const locked = await this.transaction.execute<{
      orderId: string; offerId: string; availableQuantity: number; originalQuantity: number; originalDate: string;
      requestedQuantity: number | null; requestedDate: string | null;
    }>(sql`
      SELECT accepted.id AS "orderId", offer.id AS "offerId", offer.available_quantity AS "availableQuantity",
        accepted.quantity AS "originalQuantity", to_char(offer.delivery_date, 'YYYY-MM-DD') AS "originalDate",
        request.requested_quantity AS "requestedQuantity", to_char(request.requested_delivery_date, 'YYYY-MM-DD') AS "requestedDate"
      FROM commerce.customer_order_change_approvals approval
      JOIN commerce.customer_order_change_requests request
        ON (request.organization_id, request.id) = (approval.organization_id, approval.request_id)
      JOIN commerce.confirmed_orders accepted
        ON (accepted.organization_id, accepted.id) = (request.organization_id, request.order_id)
      JOIN commerce.order_offers offer
        ON (offer.organization_id, offer.id) = (accepted.organization_id, accepted.offer_id)
      WHERE approval.organization_id = ${context.organizationId} AND approval.request_id = ${requestReference}
        AND approval.approved_at <= ${context.now}
      FOR NO KEY UPDATE OF offer
    `);
    const order = locked.rows[0];
    if (!order) return 'not_found';

    const existing = await this.transaction.execute<{ visible: boolean }>(sql`
      SELECT applied_at <= ${context.now} AS visible
      FROM commerce.applied_customer_order_changes
      WHERE organization_id = ${context.organizationId} AND request_id = ${requestReference}
    `);
    if (existing.rows[0]) return existing.rows[0].visible ? 'applied' : 'conflict';

    const previous = await this.transaction.execute<{
      quantity: number; deliveryDate: string; visible: boolean;
    }>(sql`
      SELECT change.revised_quantity AS quantity, to_char(change.revised_delivery_date, 'YYYY-MM-DD') AS "deliveryDate",
        change.applied_at <= ${context.now} AS visible
      FROM commerce.applied_customer_order_changes change
      JOIN commerce.customer_order_change_requests request
        ON (request.organization_id, request.id) = (change.organization_id, change.request_id)
      WHERE request.organization_id = ${context.organizationId} AND request.order_id = ${order.orderId}
      ORDER BY change.applied_at DESC, change.revision DESC LIMIT 1
    `);
    const prior = previous.rows[0];
    if (prior && !prior.visible) return 'conflict';
    const supersededQuantity = prior?.quantity ?? order.originalQuantity;
    const supersededDate = prior?.deliveryDate ?? order.originalDate;
    const revisedQuantity = order.requestedQuantity ?? supersededQuantity;
    const revisedDate = order.requestedDate ?? supersededDate;
    const quantityDelta = revisedQuantity - supersededQuantity;
    if (quantityDelta > order.availableQuantity) return 'insufficient_supply';

    await this.transaction.execute(sql`
      INSERT INTO commerce.applied_customer_order_changes
        (organization_id, request_id, superseded_quantity, superseded_delivery_date, revised_quantity,
         revised_delivery_date, applied_at, applied_by)
      VALUES (${context.organizationId}, ${requestReference}, ${supersededQuantity}, ${supersededDate},
        ${revisedQuantity}, ${revisedDate}, ${context.now}, ${context.principal.id})
    `);
    if (quantityDelta !== 0) {
      await this.transaction.execute(sql`
        UPDATE commerce.order_offers SET available_quantity = available_quantity - ${quantityDelta}
        WHERE organization_id = ${context.organizationId} AND id = ${order.offerId}
      `);
    }
    return 'applied';
  }

  async readAppliedChange(context: ExecutionContext, requestReference: string): Promise<AppliedCustomerOrderChange | undefined> {
    const result = await this.transaction.execute<{
      requestReference: string; orderReference: string; appliedAt: string | Date;
      supersededQuantity: number; supersededDate: string; revisedQuantity: number; revisedDate: string;
    }>(sql`
      SELECT change.request_id AS "requestReference", request.order_id AS "orderReference", change.applied_at AS "appliedAt",
        change.superseded_quantity AS "supersededQuantity", to_char(change.superseded_delivery_date, 'YYYY-MM-DD') AS "supersededDate",
        change.revised_quantity AS "revisedQuantity", to_char(change.revised_delivery_date, 'YYYY-MM-DD') AS "revisedDate"
      FROM commerce.applied_customer_order_changes change
      JOIN commerce.customer_order_change_requests request
        ON (request.organization_id, request.id) = (change.organization_id, change.request_id)
      WHERE change.organization_id = ${context.organizationId} AND change.request_id = ${requestReference}
        AND change.applied_at <= ${context.now}
    `);
    const row = result.rows[0];
    if (row) return {
      requestReference: row.requestReference, orderReference: row.orderReference, appliedAt: new Date(row.appliedAt),
      superseded: { quantity: row.supersededQuantity, deliveryDate: row.supersededDate },
      revised: { quantity: row.revisedQuantity, deliveryDate: row.revisedDate },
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
        revision.revised_quantity AS "revisedQuantity",
        to_char(revision.revised_delivery_date, 'YYYY-MM-DD') AS "revisedDeliveryDate",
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
      LEFT JOIN LATERAL (
        SELECT change.revised_quantity, change.revised_delivery_date
        FROM commerce.applied_customer_order_changes change
        JOIN commerce.customer_order_change_requests request
          ON (request.organization_id, request.id) = (change.organization_id, change.request_id)
        WHERE (request.organization_id, request.order_id) = (accepted.organization_id, accepted.id)
          AND change.applied_at <= ${context.now}
        ORDER BY change.applied_at DESC, change.revision DESC LIMIT 1
      ) revision ON true
      WHERE accepted.organization_id = ${context.organizationId} AND accepted.id = ${orderReference}
        AND accepted.confirmed_at <= ${context.now}
        ${customerId === undefined ? sql`` : sql`AND accepted.customer_principal_id = ${customerId}`}
    `);
    return result.rows[0];
  }
}
