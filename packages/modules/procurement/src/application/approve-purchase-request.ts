import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { PurchaseRequestApproval } from '../contracts.js';

export async function approvePurchaseRequest(
  context: ExecutionContext,
  input: unknown,
  repository: {
    approve(context: ExecutionContext, requestId: string): Promise<PurchaseRequestApproval | undefined>;
  },
): Promise<Result<PurchaseRequestApproval>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('procurement.request.approve')) {
    return err({ code: 'forbidden' });
  }
  const requestId = input && typeof input === 'object' && 'requestId' in input ? input.requestId : undefined;
  if (typeof requestId !== 'string' || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(requestId)) {
    return err({ code: 'invalid_input' });
  }

  const approval = await repository.approve(context, requestId);
  return approval ? ok(approval) : err({ code: 'conflict' });
}
