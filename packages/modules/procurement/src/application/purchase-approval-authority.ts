import { err, ok, type ExecutionContext, type PrincipalId, type Result } from '@wyatt/kernel';
import type { ConfigurePurchaseApprovalLimitInput, RejectedPurchaseRequest } from '../contracts.js';

export interface PurchaseApprovalAuthorityRepository {
  configureLimit(context: ExecutionContext, input: ConfigurePurchaseApprovalLimitInput): Promise<void>;
  rejectOutsideAuthority(context: ExecutionContext, requestId: string): Promise<RejectedPurchaseRequest | undefined>;
  getOwnRejection(context: ExecutionContext, requestId: string): Promise<RejectedPurchaseRequest | undefined>;
}

export async function configurePurchaseApprovalLimit(
  context: ExecutionContext,
  input: unknown,
  repository: PurchaseApprovalAuthorityRepository,
): Promise<Result<ConfigurePurchaseApprovalLimitInput>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('procurement.approval_limit.configure')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object' || Array.isArray(input)) return err({ code: 'invalid_input' });

  const { approverPrincipalId, currency, maximumAmountMinor } = input as Record<string, unknown>;
  if (
    typeof approverPrincipalId !== 'string' || !approverPrincipalId.trim() || /[\u0000-\u001f\u007f]/.test(approverPrincipalId) ||
    typeof currency !== 'string' || !/^[A-Z]{3}$/.test(currency) ||
    typeof maximumAmountMinor !== 'number' || !Number.isSafeInteger(maximumAmountMinor) || maximumAmountMinor < 0
  ) return err({ code: 'invalid_input' });

  const limit = { approverPrincipalId: approverPrincipalId as PrincipalId, currency, maximumAmountMinor };
  await repository.configureLimit(context, limit);
  return ok(limit);
}

export function readPurchaseRequestId(input: unknown): string | undefined {
  const requestId = input && typeof input === 'object' && 'requestId' in input ? input.requestId : undefined;
  if (typeof requestId === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(requestId)) return requestId;
  return undefined;
}

export async function rejectPurchaseOutsideAuthority(
  context: ExecutionContext,
  input: unknown,
  repository: PurchaseApprovalAuthorityRepository,
): Promise<Result<RejectedPurchaseRequest>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('procurement.request.reject')) {
    return err({ code: 'forbidden' });
  }
  const requestId = readPurchaseRequestId(input);
  if (!requestId) return err({ code: 'invalid_input' });
  const rejection = await repository.rejectOutsideAuthority(context, requestId);
  return rejection ? ok(rejection) : err({ code: 'conflict' });
}

export async function getOwnRejectedPurchaseRequest(
  context: ExecutionContext,
  input: unknown,
  repository: PurchaseApprovalAuthorityRepository,
): Promise<Result<RejectedPurchaseRequest>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('procurement.request.read.own')) {
    return err({ code: 'forbidden' });
  }
  const requestId = readPurchaseRequestId(input);
  if (!requestId) return err({ code: 'invalid_input' });
  const rejection = await repository.getOwnRejection(context, requestId);
  return rejection ? ok(rejection) : err({ code: 'not_found' });
}
