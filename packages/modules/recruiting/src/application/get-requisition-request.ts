import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { RequisitionRequest } from '../contracts.ts';
import type { RequisitionRequestRepository } from './requisition-request-ports.ts';

export async function getRequisitionRequest(
  context: ExecutionContext,
  input: unknown,
  repository: RequisitionRequestRepository,
): Promise<Result<RequisitionRequest>> {
  if (typeof input !== 'object' || input === null || Array.isArray(input) || typeof (input as Record<string, unknown>).requestId !== 'string') return err({ code: 'invalid_input' });
  const requestId = (input as { readonly requestId: string }).requestId;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(requestId)) return err({ code: 'invalid_input' });
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const request = await repository.getRequest(context.organizationId, requestId);
  if (!request) return err({ code: 'not_found' });
  if (context.principal.id !== request.hiringManagerId && !context.principal.permissions.includes('recruiting.requisition.read')) return err({ code: 'forbidden' });
  return ok(request);
}
