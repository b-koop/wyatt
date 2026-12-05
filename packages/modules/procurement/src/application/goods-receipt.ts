import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { ClearReceivingSafetyHoldInput, PlaceReceivingSafetyHoldInput, ReceivingSafetyHold, ReceivingSafetyHoldKey, GoodsReceipt, ReceivingOrderStatus, RecordGoodsReceiptInput, RegisterReceivingOrderInput, ReportStockCountDiscrepancyInput, StockCountDiscrepancy } from '../contracts.js';

export interface GoodsReceiptRepository {
  registerOrder(context: ExecutionContext, input: RegisterReceivingOrderInput): Promise<boolean>;
  recordReceipt(context: ExecutionContext, input: RecordGoodsReceiptInput): Promise<boolean>;
  reportStockCount(context: ExecutionContext, input: ReportStockCountDiscrepancyInput): Promise<boolean>;
  findStockCount(context: ExecutionContext, countReference: string): Promise<StockCountDiscrepancy | undefined>;
  placeSafetyHold(context: ExecutionContext, input: PlaceReceivingSafetyHoldInput): Promise<boolean>;
  clearSafetyHold(context: ExecutionContext, input: ClearReceivingSafetyHoldInput): Promise<boolean>;
  findSafetyHold(context: ExecutionContext, input: ReceivingSafetyHoldKey): Promise<ReceivingSafetyHold | undefined>;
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

export async function reportStockCountDiscrepancy(
  context: ExecutionContext,
  input: unknown,
  repository: GoodsReceiptRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('procurement.stock_count.report')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { orderReference, countReference, countedQuantity } = input as Record<string, unknown>;
  if (!isReference(orderReference) || !isReference(countReference) ||
      !(countedQuantity === 0 || isQuantity(countedQuantity))) return err({ code: 'invalid_input' });
  const recorded = await repository.reportStockCount(context, {
    orderReference: orderReference.trim(), countReference: countReference.trim(), countedQuantity,
  });
  return recorded ? ok(true) : err({ code: 'conflict' });
}

export async function getStockCountDiscrepancy(
  context: ExecutionContext,
  input: unknown,
  repository: GoodsReceiptRepository,
): Promise<Result<StockCountDiscrepancy>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('procurement.stock_count.read')) {
    return err({ code: 'forbidden' });
  }
  const countReference = input && typeof input === 'object' && 'countReference' in input ? input.countReference : undefined;
  if (!isReference(countReference)) return err({ code: 'invalid_input' });
  const discrepancy = await repository.findStockCount(context, countReference.trim());
  return discrepancy ? ok(discrepancy) : err({ code: 'not_found' });
}

function readSafetyHoldKey(input: unknown): ReceivingSafetyHoldKey | undefined {
  if (!input || typeof input !== 'object') return undefined;
  const { orderReference, holdReference } = input as Record<string, unknown>;
  if (!isReference(orderReference) || !isReference(holdReference)) return undefined;
  return { orderReference: orderReference.trim(), holdReference: holdReference.trim() };
}

export async function placeReceivingSafetyHold(
  context: ExecutionContext,
  input: unknown,
  repository: GoodsReceiptRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('procurement.receiving.safety_hold.place')) {
    return err({ code: 'forbidden' });
  }
  const key = readSafetyHoldKey(input);
  if (!key) return err({ code: 'invalid_input' });
  const { hazard, procedureReference } = input as Record<string, unknown>;
  if (!isReference(hazard) || !isReference(procedureReference)) return err({ code: 'invalid_input' });
  const recorded = await repository.placeSafetyHold(context, {
    ...key, hazard: hazard.trim(), procedureReference: procedureReference.trim(),
  });
  return recorded ? ok(true) : err({ code: 'conflict' });
}

export async function clearReceivingSafetyHold(
  context: ExecutionContext,
  input: unknown,
  repository: GoodsReceiptRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('procurement.receiving.safety_hold.clear')) {
    return err({ code: 'forbidden' });
  }
  const key = readSafetyHoldKey(input);
  if (!key) return err({ code: 'invalid_input' });
  const { clearanceReference } = input as Record<string, unknown>;
  if (!isReference(clearanceReference)) return err({ code: 'invalid_input' });
  const recorded = await repository.clearSafetyHold(context, { ...key, clearanceReference: clearanceReference.trim() });
  return recorded ? ok(true) : err({ code: 'conflict' });
}

export async function getReceivingSafetyHold(
  context: ExecutionContext,
  input: unknown,
  repository: GoodsReceiptRepository,
): Promise<Result<ReceivingSafetyHold>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('procurement.receiving.order.read')) {
    return err({ code: 'forbidden' });
  }
  const key = readSafetyHoldKey(input);
  if (!key) return err({ code: 'invalid_input' });
  const hold = await repository.findSafetyHold(context, key);
  return hold ? ok(hold) : err({ code: 'not_found' });
}
