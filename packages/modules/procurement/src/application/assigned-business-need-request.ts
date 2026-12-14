import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { AssignedBusinessNeedRequest } from '../contracts.js';

export async function getAssignedBusinessNeedRequestQueue(
  context: ExecutionContext,
  _input: unknown,
  repository: { listAssigned(context: ExecutionContext): Promise<AssignedBusinessNeedRequest[]> },
): Promise<Result<AssignedBusinessNeedRequest[]>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('procurement.request.read_assigned')) return err({ code: 'forbidden' });
  return ok(await repository.listAssigned(context));
}

export async function getAssignedBusinessNeedRequest(
  context: ExecutionContext,
  value: unknown,
  repository: { getAssigned(context: ExecutionContext, requestId: string): Promise<AssignedBusinessNeedRequest | undefined> },
): Promise<Result<AssignedBusinessNeedRequest>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('procurement.request.read_assigned')) return err({ code: 'forbidden' });
  const requestId = value && typeof value === 'object' && !Array.isArray(value) && 'requestId' in value
    ? (value as { requestId?: unknown }).requestId : undefined;
  if (typeof requestId !== 'string' || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(requestId)) return err({ code: 'invalid_input' });
  const request = await repository.getAssigned(context, requestId);
  return request ? ok(request) : err({ code: 'not_found' });
}
