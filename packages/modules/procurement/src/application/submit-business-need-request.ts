import { isIsoCalendarDate } from './calendar-date.ts';
import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { BusinessNeedRequest, SubmitBusinessNeedRequestInput } from '../contracts.js';
import type { BusinessNeedRequestRepository } from './ports.js';

export async function submitBusinessNeedRequest(
  context: ExecutionContext,
  value: unknown,
  repository: BusinessNeedRequestRepository,
): Promise<Result<BusinessNeedRequest>> {
  if (isMissingDeliveryLocation(value)) {
    return err({ code: 'invalid_input', details: { missingFields: ['deliveryLocation'] } });
  }
  if (!isInput(value)) return err({ code: 'invalid_input' });
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('procurement.request.create')) {
    return err({ code: 'forbidden' });
  }
  const input: SubmitBusinessNeedRequestInput = {
    item: value.item.trim(),
    quantity: value.quantity,
    workSite: value.workSite.trim(),
    ...(value.requestingTeam === undefined ? {} : { requestingTeam: value.requestingTeam.trim() }),
    requestedDeliveryDate: value.requestedDeliveryDate,
    purpose: value.purpose.trim(),
    ...(value.estimatedCost ? { estimatedCost: value.estimatedCost } : {}),
    priorCommitmentMadeWithoutApproval: value.priorCommitmentMadeWithoutApproval ?? false,
  };
  const request = await repository.create(
    context.organizationId,
    context.principal.id,
    input,
    new Date(context.now),
  );
  return ok(request);
}

function isInput(value: unknown): value is SubmitBusinessNeedRequestInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  const textFields = ['item', 'workSite', 'purpose'];
  for (const key of textFields) {
    const field = record[key];
    if (typeof field !== 'string' || field.trim().length === 0 || /[\u0000-\u001f\u007f]/.test(field)) return false;
  }
  if (record.requestingTeam !== undefined && (typeof record.requestingTeam !== 'string' || record.requestingTeam.trim().length === 0 || /[\u0000-\u001f\u007f]/.test(record.requestingTeam))) return false;
  if (!Number.isSafeInteger(record.quantity) || (record.quantity as number) <= 0) return false;
  if (typeof record.requestedDeliveryDate !== 'string' || !isIsoCalendarDate(record.requestedDeliveryDate)) return false;
  if (record.estimatedCost !== undefined && !isEstimatedCost(record.estimatedCost)) return false;
  if (record.priorCommitmentMadeWithoutApproval !== undefined && typeof record.priorCommitmentMadeWithoutApproval !== 'boolean') return false;
  return true;
}

function isMissingDeliveryLocation(value: unknown): boolean {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const location = (value as Record<string, unknown>).workSite;
  return typeof location !== 'string' || location.trim().length === 0;
}

function isEstimatedCost(value: unknown): boolean {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const { amountMinor, currency } = value as Record<string, unknown>;
  return typeof amountMinor === 'number' && Number.isSafeInteger(amountMinor) && amountMinor > 0
    && typeof currency === 'string' && /^[A-Z]{3}$/.test(currency);
}
