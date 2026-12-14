import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { RequisitionRequest, RequisitionRequestInput } from '../contracts.ts';
import type { RequisitionRequestRepository } from './requisition-request-ports.ts';

export async function requestRequisition(
  context: ExecutionContext,
  value: unknown,
  repository: RequisitionRequestRepository,
): Promise<Result<RequisitionRequest>> {
  if (!isRequestInput(value)) return err({ code: 'invalid_input' });
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('recruiting.requisition.request.own')) return err({ code: 'forbidden' });
  const input: RequisitionRequestInput = {
    roleTitle: value.roleTitle.trim(),
    businessNeed: value.businessNeed.trim(),
    duties: value.duties.trim(),
    location: value.location.trim(),
  };
  return ok(await repository.createRequest(context.organizationId, input, new Date(context.now), context.principal.id));
}

function isRequestInput(value: unknown): value is RequisitionRequestInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  for (const key of ['roleTitle', 'businessNeed', 'duties', 'location']) {
    const field = record[key];
    if (typeof field !== 'string' || field.trim().length === 0 || /[\u0000-\u001f\u007f]/.test(field)) return false;
  }
  return true;
}
