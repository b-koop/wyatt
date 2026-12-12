import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { AssignedBusinessNeedRequest, AssignBusinessNeedRequestInput } from '../contracts.js';

export async function assignBusinessNeedRequest(
  context: ExecutionContext,
  value: unknown,
  repository: { assign(context: ExecutionContext, input: AssignBusinessNeedRequestInput): Promise<AssignedBusinessNeedRequest | undefined> },
): Promise<Result<AssignedBusinessNeedRequest>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('procurement.request.assign')) return err({ code: 'forbidden' });
  if (!isInput(value)) return err({ code: 'invalid_input' });
  const assigned = await repository.assign(context, value);
  return assigned ? ok(assigned) : err({ code: 'conflict' });
}

function isInput(value: unknown): value is AssignBusinessNeedRequestInput {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return typeof record.requestId === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(record.requestId)
    && typeof record.approverPrincipalId === 'string' && record.approverPrincipalId.trim().length > 0;
}
