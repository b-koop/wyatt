import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { GoodsReceipt, ReceivingOrderStatus, RecordGoodsReceiptInput, RegisterReceivingOrderInput } from '../contracts.js';

export interface GoodsReceiptRepository {
  registerOrder(context: ExecutionContext, input: RegisterReceivingOrderInput): Promise<boolean>;
  recordReceipt(context: ExecutionContext, input: RecordGoodsReceiptInput): Promise<boolean>;
  findOrderStatus(context: ExecutionContext, orderReference: string): Promise<ReceivingOrderStatus | undefined>;
}

function isReference(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && !/[\u0000-\u001f\u007f]/.test(value);
}

function isQuantity(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

export async function registerReceivingOrder(
  context: ExecutionContext,
  input: unknown,
  repository: GoodsReceiptRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('procurement.receiving.order.register')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { orderReference, itemReference, orderedQuantity } = input as Record<string, unknown>;
  if (!isReference(orderReference) || !isReference(itemReference) || !isQuantity(orderedQuantity)) {
    return err({ code: 'invalid_input' });
  }
  const recorded = await repository.registerOrder(context, {
    orderReference: orderReference.trim(), itemReference: itemReference.trim(), orderedQuantity,
  });
  return recorded ? ok(true) : err({ code: 'conflict' });
}

export async function recordGoodsReceipt(
  context: ExecutionContext,
  input: unknown,
  repository: GoodsReceiptRepository,
): Promise<Result<GoodsReceipt>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('procurement.receiving.receipt.record')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { orderReference, receiptReference, acceptedQuantity, disputedQuantity = 0 } = input as Record<string, unknown>;
  if (!isReference(orderReference) || !isReference(receiptReference) ||
      !(acceptedQuantity === 0 || isQuantity(acceptedQuantity)) ||
      !(disputedQuantity === 0 || isQuantity(disputedQuantity)) ||
      !isQuantity(acceptedQuantity + disputedQuantity)) {
    return err({ code: 'invalid_input' });
  }
  const receipt = {
    orderReference: orderReference.trim(), receiptReference: receiptReference.trim(), acceptedQuantity,
    ...(disputedQuantity > 0 ? { disputedQuantity } : {}),
  };
  const recorded = await repository.recordReceipt(context, receipt);
  return recorded ? ok({ ...receipt, receivedAt: context.now }) : err({ code: 'conflict' });
}

export async function getReceivingOrderStatus(
  context: ExecutionContext,
  input: unknown,
  repository: GoodsReceiptRepository,
): Promise<Result<ReceivingOrderStatus>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('procurement.receiving.order.read')) {
    return err({ code: 'forbidden' });
  }
  const orderReference = input && typeof input === 'object' && 'orderReference' in input ? input.orderReference : undefined;
  if (!isReference(orderReference)) return err({ code: 'invalid_input' });
  const status = await repository.findOrderStatus(context, orderReference.trim());
  return status ? ok(status) : err({ code: 'not_found' });
}
