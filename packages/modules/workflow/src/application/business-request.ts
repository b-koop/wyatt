import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { BusinessRequestReceipt, ConfigureBusinessRequestRouteInput, SubmitBusinessRequestInput } from '../contracts.js';

export interface BusinessRequestRepository {
  configureRoute(context: ExecutionContext, input: ConfigureBusinessRequestRouteInput): Promise<boolean>;
  submit(context: ExecutionContext, input: SubmitBusinessRequestInput): Promise<string | undefined>;
  findOwn(context: ExecutionContext, id: string): Promise<BusinessRequestReceipt | undefined>;
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && !/[\u0000-\u001f\u007f]/.test(value);
}

export async function configureBusinessRequestRoute(
  context: ExecutionContext,
  input: unknown,
  repository: BusinessRequestRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workflow.business_request.route.configure')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { businessArea, nextStepOwner } = input as Record<string, unknown>;
  if (!isText(businessArea) || !isText(nextStepOwner)) return err({ code: 'invalid_input' });
  const configured = await repository.configureRoute(context, { businessArea: businessArea.trim(), nextStepOwner: nextStepOwner.trim() });
  return configured ? ok(true) : err({ code: 'conflict' });
}

export async function submitBusinessRequest(
  context: ExecutionContext,
  input: unknown,
  repository: BusinessRequestRepository,
): Promise<Result<string>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workflow.business_request.submit.own')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { requestReference, businessArea, description, supportingInformation } = input as Record<string, unknown>;
  if (!isText(requestReference) || !isText(businessArea) || !isText(description) || !isText(supportingInformation)) {
    return err({ code: 'invalid_input' });
  }
  const id = await repository.submit(context, {
    requestReference: requestReference.trim(), businessArea: businessArea.trim(),
    description: description.trim(), supportingInformation: supportingInformation.trim(),
  });
  return id ? ok(id) : err({ code: 'conflict' });
}

export async function getOwnBusinessRequest(
  context: ExecutionContext,
  input: unknown,
  repository: BusinessRequestRepository,
): Promise<Result<BusinessRequestReceipt>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workflow.business_request.read.own')) {
    return err({ code: 'forbidden' });
  }
  const id = input && typeof input === 'object' && 'requestId' in input ? input.requestId : undefined;
  if (typeof id !== 'string' || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) return err({ code: 'invalid_input' });
  const request = await repository.findOwn(context, id);
  return request ? ok(request) : err({ code: 'not_found' });
}
