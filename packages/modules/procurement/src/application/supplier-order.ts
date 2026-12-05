import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { AssignOrderToSupplierInput, ConfirmSupplierOrderInput, ReportSupplierOrderDelayInput, SupplierOrder } from '../contracts.js';
import { isIsoCalendarDate } from './calendar-date.ts';

export interface SupplierOrderRepository {
  assign(context: ExecutionContext, input: AssignOrderToSupplierInput): Promise<boolean>;
  confirm(context: ExecutionContext, input: ConfirmSupplierOrderInput): Promise<boolean>;
  reportDelay(context: ExecutionContext, input: ReportSupplierOrderDelayInput): Promise<boolean>;
  find(context: ExecutionContext, orderReference: string, assignedSupplierOnly: boolean): Promise<SupplierOrder | undefined>;
}

function isReference(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && !/[\u0000-\u001f\u007f]/.test(value);
}

export async function assignOrderToSupplier(
  context: ExecutionContext,
  input: unknown,
  repository: SupplierOrderRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('procurement.supplier_order.assign')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { orderReference, supplierPrincipalId } = input as Record<string, unknown>;
  if (!isReference(orderReference) || !isReference(supplierPrincipalId)) return err({ code: 'invalid_input' });
  const assigned = await repository.assign(context, {
    orderReference: orderReference.trim(), supplierPrincipalId: supplierPrincipalId.trim(),
  });
  return assigned ? ok(true) : err({ code: 'conflict' });
}

export async function confirmSupplierOrder(
  context: ExecutionContext,
  input: unknown,
  repository: SupplierOrderRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('procurement.supplier_order.confirm.own')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { orderReference, deliveryDate } = input as Record<string, unknown>;
  if (!isReference(orderReference) || typeof deliveryDate !== 'string' || !isIsoCalendarDate(deliveryDate) ||
      deliveryDate < context.now.toISOString().slice(0, 10)) return err({ code: 'invalid_input' });
  const confirmed = await repository.confirm(context, { orderReference: orderReference.trim(), deliveryDate });
  return confirmed ? ok(true) : err({ code: 'conflict' });
}

export async function getSupplierOrder(
  context: ExecutionContext,
  input: unknown,
  repository: SupplierOrderRepository,
): Promise<Result<SupplierOrder>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const canReadAll = context.principal.permissions.includes('procurement.supplier_order.read');
  if (!canReadAll && !context.principal.permissions.includes('procurement.supplier_order.read.own')) {
    return err({ code: 'forbidden' });
  }
  const reference = input && typeof input === 'object' && 'orderReference' in input ? input.orderReference : undefined;
  if (!isReference(reference)) return err({ code: 'invalid_input' });
  const order = await repository.find(context, reference.trim(), !canReadAll);
  return order ? ok(order) : err({ code: 'not_found' });
}

export async function reportSupplierOrderDelay(
  context: ExecutionContext,
  input: unknown,
  repository: SupplierOrderRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('procurement.supplier_order.delay.report.own')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { orderReference, revisedDeliveryDate } = input as Record<string, unknown>;
  if (!isReference(orderReference) || typeof revisedDeliveryDate !== 'string' ||
      !isIsoCalendarDate(revisedDeliveryDate) || revisedDeliveryDate < context.now.toISOString().slice(0, 10)) {
    return err({ code: 'invalid_input' });
  }
  const reported = await repository.reportDelay(context, { orderReference: orderReference.trim(), revisedDeliveryDate });
  return reported ? ok(true) : err({ code: 'conflict' });
}
