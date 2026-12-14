import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { RecordSupplierDeliveryFailureInput, SupplierDeliveryFailure } from '../contracts.js';
import { isIsoCalendarDate } from './calendar-date.ts';

export interface SupplierDeliveryFailureRepository {
  record(context: ExecutionContext, input: RecordSupplierDeliveryFailureInput): Promise<boolean>;
  find(context: ExecutionContext, reference: string): Promise<SupplierDeliveryFailure | undefined>;
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && !/[\u0000-\u001f\u007f]/.test(value);
}

export async function recordSupplierDeliveryFailure(
  context: ExecutionContext,
  input: unknown,
  repository: SupplierDeliveryFailureRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('procurement.supplier_delivery_failure.record')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { failureReference, orderReference, supplierId, agreedDeliveryDate, operationalImpact, supplierResponse } =
    input as Record<string, unknown>;
  if (!isText(failureReference) || !isText(orderReference) || !isText(operationalImpact) || !isText(supplierResponse) ||
      typeof supplierId !== 'string' || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(supplierId) ||
      typeof agreedDeliveryDate !== 'string' || !isIsoCalendarDate(agreedDeliveryDate) ||
      agreedDeliveryDate >= context.now.toISOString().slice(0, 10)) return err({ code: 'invalid_input' });

  const recorded = await repository.record(context, {
    failureReference: failureReference.trim(), orderReference: orderReference.trim(), supplierId,
    agreedDeliveryDate, operationalImpact: operationalImpact.trim(), supplierResponse: supplierResponse.trim(),
  });
  return recorded ? ok(true) : err({ code: 'conflict' });
}

export async function getSupplierDeliveryFailure(
  context: ExecutionContext,
  input: unknown,
  repository: SupplierDeliveryFailureRepository,
): Promise<Result<SupplierDeliveryFailure>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('procurement.supplier_delivery_failure.read')) {
    return err({ code: 'forbidden' });
  }
  const reference = input && typeof input === 'object' && 'failureReference' in input ? input.failureReference : undefined;
  if (!isText(reference)) return err({ code: 'invalid_input' });
  const failure = await repository.find(context, reference.trim());
  return failure ? ok(failure) : err({ code: 'not_found' });
}
