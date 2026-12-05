import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { ReturnPurchaseRequestInput, ReturnedPurchaseRequest } from '../contracts.js';

export interface PurchaseRequestClarificationRepository {
  returnForClarification(context: ExecutionContext, input: ReturnPurchaseRequestInput): Promise<ReturnedPurchaseRequest | undefined>;
  getOwnReturn(context: ExecutionContext, requestId: string): Promise<ReturnedPurchaseRequest | undefined>;
}

function readRequestId(input: unknown): string | undefined {
  const requestId = input && typeof input === 'object' && 'requestId' in input ? input.requestId : undefined;
  if (typeof requestId === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(requestId)) return requestId;
  return undefined;
}

export async function returnPurchaseRequest(
  context: ExecutionContext,
  input: unknown,
  repository: PurchaseRequestClarificationRepository,
): Promise<Result<ReturnedPurchaseRequest>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('procurement.request.return')) {
    return err({ code: 'forbidden' });
  }
  const requestId = readRequestId(input);
  const reason = input && typeof input === 'object' && 'clarificationReason' in input ? input.clarificationReason : undefined;
  if (!requestId || typeof reason !== 'string' || !reason.trim() || /[\u0000-\u001f\u007f]/.test(reason)) {
    return err({ code: 'invalid_input' });
  }
  const result = await repository.returnForClarification(context, { requestId, clarificationReason: reason.trim() });
  return result ? ok(result) : err({ code: 'conflict' });
}

export async function getOwnReturnedPurchaseRequest(
  context: ExecutionContext,
  input: unknown,
  repository: PurchaseRequestClarificationRepository,
): Promise<Result<ReturnedPurchaseRequest>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('procurement.request.read.own')) {
    return err({ code: 'forbidden' });
  }
  const requestId = readRequestId(input);
  if (!requestId) return err({ code: 'invalid_input' });

  const result = await repository.getOwnReturn(context, requestId);
  return result ? ok(result) : err({ code: 'not_found' });
}
