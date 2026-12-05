import { err, ok, type ExecutionContext } from '@wyatt/kernel';

type OfferedTerms = {
  product: string;
  unitPriceMinor: number;
  currency: string;
  deliveryDate: string;
};

export type PublishOrderOfferInput = OfferedTerms & { offerId: string; availableQuantity: number };
export type CheckOrderAvailabilityInput = { offerId: string; quantity: number; requestedDeliveryDate: string };

type AvailableOrderOption = OfferedTerms & { offerId: string; status: 'option' };

export type OrderAvailability = Pick<CheckOrderAvailabilityInput, 'quantity' | 'requestedDeliveryDate'> & (
  | { status: 'available_for_confirmation' }
  | { status: 'unavailable'; reason: 'insufficient_supply' | 'delivery_date_unavailable'; alternative: AvailableOrderOption | null }
);

export type ConfirmCustomerOrderInput = {
  offerId: string;
  orderReference: string;
  customerPrincipalId: string;
  quantity: number;
};
export type ConfirmedCustomerOrder = OfferedTerms & {
  orderReference: string;
  quantity: number;
  status: 'confirmed';
};

export type CustomerOrder = Omit<ConfirmedCustomerOrder, 'status'> & {
  status: ConfirmedCustomerOrder['status'] | 'fulfillment_started' | 'delivery_failed';
};

export type ConfirmedOrderForFulfillment = Pick<CustomerOrder,
  'orderReference' | 'product' | 'quantity' | 'deliveryDate' | 'status'>;

export type ReportOrderCapacityConstraintInput = {
  orderReference: string;
  reason: string;
  proposedDeliveryDate?: string;
};

export type OrderCapacityReview = {
  orderReference: string;
  reason: string;
  proposedDeliveryDate: string | null;
  agreedDeliveryDate: string;
  status: 'pending_customer_review';
  reportedAt: Date;
};

export type FailedDeliveryAttemptInput = {
  orderReference: string;
  attemptReference: string;
  reason: string;
  nextAction: string;
};

export type FailedDeliveryAttempt = FailedDeliveryAttemptInput & { reportedAt: Date };

export type RequestCustomerOrderChangeInput = {
  orderReference: string;
  requestReference: string;
  requestedQuantity?: number;
  requestedDeliveryDate?: string;
};

export type CustomerOrderChangeReceipt = {
  orderReference: string;
  requestReference: string;
  status: 'pending_review';
};

export type CustomerOrderChangeReview = Omit<CustomerOrderChangeReceipt, 'status'> & {
  status: CustomerOrderChangeReceipt['status'] | 'approved' | 'applied';
  requestedQuantity: number | null;
  requestedDeliveryDate: string | null;
  requestedAt: Date;
  acceptedOrder: CustomerOrder;
};

export type AppliedCustomerOrderChange = {
  orderReference: string;
  requestReference: string;
  superseded: { quantity: number; deliveryDate: string };
  revised: { quantity: number; deliveryDate: string };
  appliedAt: Date;
};

export interface CustomerOrdersRepository {
  publish(context: ExecutionContext, input: PublishOrderOfferInput): Promise<boolean>;
  readAvailability(context: ExecutionContext, input: CheckOrderAvailabilityInput): Promise<{
    availableQuantity: number; deliveryDate: string; alternative: AvailableOrderOption | null;
  } | undefined>;
  confirm(context: ExecutionContext, input: ConfirmCustomerOrderInput): Promise<
    { order: ConfirmedCustomerOrder } | { code: 'not_found' | 'conflict' | 'insufficient_supply' }
  >;
  reportCapacityConstraint(context: ExecutionContext, input: ReportOrderCapacityConstraintInput): Promise<'recorded' | 'not_found' | 'conflict'>;
  readCapacityReview(context: ExecutionContext, orderReference: string): Promise<OrderCapacityReview | undefined>;
  startFulfillment(context: ExecutionContext, orderReference: string): Promise<boolean>;
  recordFailedAttempt(context: ExecutionContext, input: FailedDeliveryAttemptInput): Promise<'recorded' | 'not_found' | 'conflict'>;
  readFailedAttempt(context: ExecutionContext, attemptReference: string): Promise<FailedDeliveryAttempt | undefined>;
  requestChange(context: ExecutionContext, input: RequestCustomerOrderChangeInput): Promise<'recorded' | 'not_found' | 'conflict'>;
  readChangeForReview(context: ExecutionContext, requestReference: string): Promise<CustomerOrderChangeReview | undefined>;
  approveChange(context: ExecutionContext, requestReference: string): Promise<boolean>;
  applyChange(context: ExecutionContext, requestReference: string): Promise<'applied' | 'not_found' | 'conflict' | 'insufficient_supply'>;
  readAppliedChange(context: ExecutionContext, requestReference: string): Promise<AppliedCustomerOrderChange | undefined>;
  read(context: ExecutionContext, orderReference: string, audience: 'customer' | 'fulfillment'): Promise<CustomerOrder | undefined>;
}

function permitted(context: ExecutionContext, permission: string) {
  return context.principal.kind === 'user' && context.principal.permissions.includes(permission);
}

function fields(input: unknown) {
  return input && typeof input === 'object' ? input as Record<string, unknown> : {};
}

function readId(value: unknown) {
  return typeof value === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value)
    ? value.toLowerCase() : undefined;
}

function readText(value: unknown, limit: number) {
  return typeof value === 'string' && value.length <= limit && !/[\u0000-\u001f\u007f]/u.test(value)
    ? value.trim() : undefined;
}

function isQuantity(value: unknown, minimum: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= minimum && value <= 2_147_483_647;
}

function isCalendarDate(value: unknown): value is string {
  if (typeof value !== 'string' || value.startsWith('0000') || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export async function publishOrderOffer(context: ExecutionContext, input: unknown, repository: CustomerOrdersRepository) {
  if (!permitted(context, 'commerce.offer.publish')) return err({ code: 'forbidden' });
  const data = fields(input);
  const offerId = readId(data.offerId);
  const product = readText(data.product, 300);
  const { availableQuantity, unitPriceMinor, currency, deliveryDate } = data;
  if (!offerId || !product || !isQuantity(availableQuantity, 0)
    || typeof unitPriceMinor !== 'number' || !Number.isSafeInteger(unitPriceMinor) || unitPriceMinor <= 0
    || typeof currency !== 'string' || !/^[A-Z]{3}$/.test(currency) || !isCalendarDate(deliveryDate)
    || deliveryDate < context.now.toISOString().slice(0, 10)) {
    return err({ code: 'invalid_input' });
  }

  return await repository.publish(context, { offerId, product, availableQuantity, unitPriceMinor, currency, deliveryDate })
    ? ok(true as const) : err({ code: 'conflict' });
}

export async function checkOrderAvailability(context: ExecutionContext, input: unknown, repository: CustomerOrdersRepository) {
  if (!permitted(context, 'commerce.order.confirm')) return err({ code: 'forbidden' });
  const data = fields(input);
  const offerId = readId(data.offerId);
  const { quantity, requestedDeliveryDate } = data;
  if (!offerId || !isQuantity(quantity, 1) || !isCalendarDate(requestedDeliveryDate)) return err({ code: 'invalid_input' });

  const offer = await repository.readAvailability(context, { offerId, quantity, requestedDeliveryDate });
  if (!offer) return err({ code: 'not_found' });

  const dateAvailable = offer.deliveryDate === requestedDeliveryDate && requestedDeliveryDate >= context.now.toISOString().slice(0, 10);
  if (dateAvailable && offer.availableQuantity >= quantity) {
    return ok<OrderAvailability>({ status: 'available_for_confirmation', quantity, requestedDeliveryDate });
  }
  return ok<OrderAvailability>({
    status: 'unavailable', quantity, requestedDeliveryDate,
    reason: dateAvailable ? 'insufficient_supply' : 'delivery_date_unavailable', alternative: offer.alternative,
  });
}

export async function confirmCustomerOrder(context: ExecutionContext, input: unknown, repository: CustomerOrdersRepository) {
  if (!permitted(context, 'commerce.order.confirm')) return err({ code: 'forbidden' });
  const data = fields(input);
  const orderReference = readId(data.orderReference);
  const offerId = readId(data.offerId);
  const customerPrincipalId = readText(data.customerPrincipalId, 200);
  if (!orderReference || !offerId || !customerPrincipalId || !isQuantity(data.quantity, 1)) {
    return err({ code: 'invalid_input' });
  }

  const result = await repository.confirm(context, { orderReference, offerId, customerPrincipalId, quantity: data.quantity });
  if ('order' in result) return ok(result.order);
  if (result.code === 'insufficient_supply') return err({ code: 'conflict', details: { reason: result.code } });
  return err({ code: result.code });
}

export async function reportOrderCapacityConstraint(context: ExecutionContext, input: unknown, repository: CustomerOrdersRepository) {
  if (!permitted(context, 'commerce.order.capacity.report')) return err({ code: 'forbidden' });
  const data = fields(input);
  const orderReference = readId(data.orderReference);
  const reason = readText(data.reason, 4000);
  const { proposedDeliveryDate } = data;
  if (!orderReference || !reason || (proposedDeliveryDate !== undefined && !isCalendarDate(proposedDeliveryDate))) {
    return err({ code: 'invalid_input' });
  }

  const result = await repository.reportCapacityConstraint(context, { orderReference, reason, proposedDeliveryDate });
  return result === 'recorded' ? ok(true as const) : err({ code: result });
}

export async function getOrderCapacityReview(context: ExecutionContext, input: unknown, repository: CustomerOrdersRepository) {
  if (!permitted(context, 'commerce.order.capacity.review')) return err({ code: 'forbidden' });
  const orderReference = readId(fields(input).orderReference);
  if (!orderReference) return err({ code: 'invalid_input' });

  const review = await repository.readCapacityReview(context, orderReference);
  return review ? ok(review) : err({ code: 'not_found' });
}

export async function startOrderFulfillment(context: ExecutionContext, input: unknown, repository: CustomerOrdersRepository) {
  if (!permitted(context, 'commerce.order.fulfillment.start')) return err({ code: 'forbidden' });
  const orderReference = readId(fields(input).orderReference);
  if (!orderReference) return err({ code: 'invalid_input' });

  return await repository.startFulfillment(context, orderReference)
    ? ok(true as const) : err({ code: 'not_found' });
}

export async function recordFailedDeliveryAttempt(context: ExecutionContext, input: unknown, repository: CustomerOrdersRepository) {
  if (!permitted(context, 'commerce.order.delivery_failure.report')) return err({ code: 'forbidden' });
  const data = fields(input);
  const orderReference = readId(data.orderReference);
  const attemptReference = readId(data.attemptReference);
  const reason = readText(data.reason, 4000);
  const nextAction = readText(data.nextAction, 4000);
  if (!orderReference || !attemptReference || !reason || !nextAction) return err({ code: 'invalid_input' });

  const result = await repository.recordFailedAttempt(context, { orderReference, attemptReference, reason, nextAction });
  return result === 'recorded' ? ok(true as const) : err({ code: result });
}

export async function getFailedDeliveryAttempt(context: ExecutionContext, input: unknown, repository: CustomerOrdersRepository) {
  if (!permitted(context, 'commerce.order.delivery_failure.review')) return err({ code: 'forbidden' });
  const attemptReference = readId(fields(input).attemptReference);
  if (!attemptReference) return err({ code: 'invalid_input' });

  const attempt = await repository.readFailedAttempt(context, attemptReference);
  return attempt ? ok(attempt) : err({ code: 'not_found' });
}

export async function requestCustomerOrderChange(context: ExecutionContext, input: unknown, repository: CustomerOrdersRepository) {
  if (!permitted(context, 'commerce.order.change.request')) return err({ code: 'forbidden' });
  const data = fields(input);
  const orderReference = readId(data.orderReference);
  const requestReference = readId(data.requestReference);
  const { requestedQuantity, requestedDeliveryDate } = data;
  if (!orderReference || !requestReference
    || (requestedQuantity === undefined && requestedDeliveryDate === undefined)
    || (requestedQuantity !== undefined && !isQuantity(requestedQuantity, 1))
    || (requestedDeliveryDate !== undefined && !isCalendarDate(requestedDeliveryDate))) {
    return err({ code: 'invalid_input' });
  }

  const result = await repository.requestChange(context, { orderReference, requestReference, requestedQuantity, requestedDeliveryDate });
  return result === 'recorded'
    ? ok({ orderReference, requestReference, status: 'pending_review' as const })
    : err({ code: result });
}

export async function getCustomerOrderChangeForReview(context: ExecutionContext, input: unknown, repository: CustomerOrdersRepository) {
  if (!permitted(context, 'commerce.order.change.review')) return err({ code: 'forbidden' });
  const requestReference = readId(fields(input).requestReference);
  if (!requestReference) return err({ code: 'invalid_input' });

  const request = await repository.readChangeForReview(context, requestReference);
  return request ? ok(request) : err({ code: 'not_found' });
}

export async function approveCustomerOrderChange(context: ExecutionContext, input: unknown, repository: CustomerOrdersRepository) {
  if (!permitted(context, 'commerce.order.change.approve')) return err({ code: 'forbidden' });
  const requestReference = readId(fields(input).requestReference);
  if (!requestReference) return err({ code: 'invalid_input' });

  return await repository.approveChange(context, requestReference)
    ? ok(true as const) : err({ code: 'not_found' });
}

export async function applyApprovedCustomerOrderChange(context: ExecutionContext, input: unknown, repository: CustomerOrdersRepository) {
  if (!permitted(context, 'commerce.order.change.apply')) return err({ code: 'forbidden' });
  const requestReference = readId(fields(input).requestReference);
  if (!requestReference) return err({ code: 'invalid_input' });

  const result = await repository.applyChange(context, requestReference);
  if (result === 'applied') return ok(true as const);
  if (result === 'insufficient_supply') return err({ code: 'conflict', details: { reason: result } });
  return err({ code: result });
}

export async function getAppliedCustomerOrderChange(context: ExecutionContext, input: unknown, repository: CustomerOrdersRepository) {
  if (!permitted(context, 'commerce.order.read.fulfillment')) return err({ code: 'forbidden' });
  const requestReference = readId(fields(input).requestReference);
  if (!requestReference) return err({ code: 'invalid_input' });

  const change = await repository.readAppliedChange(context, requestReference);
  return change ? ok(change) : err({ code: 'not_found' });
}

export async function getConfirmedCustomerOrder(context: ExecutionContext, input: unknown, repository: CustomerOrdersRepository) {
  if (!permitted(context, 'commerce.order.read.own')) return err({ code: 'forbidden' });
  const orderReference = readId(fields(input).orderReference);
  if (!orderReference) return err({ code: 'invalid_input' });

  const order = await repository.read(context, orderReference, 'customer');
  return order ? ok(order) : err({ code: 'not_found' });
}

export async function getOrderForFulfillment(context: ExecutionContext, input: unknown, repository: CustomerOrdersRepository) {
  if (!permitted(context, 'commerce.order.read.fulfillment')) return err({ code: 'forbidden' });
  const orderReference = readId(fields(input).orderReference);
  if (!orderReference) return err({ code: 'invalid_input' });

  const order = await repository.read(context, orderReference, 'fulfillment');
  if (!order) return err({ code: 'not_found' });
  const { product, quantity, deliveryDate, status } = order;
  return ok({ orderReference, product, quantity, deliveryDate, status });
}
