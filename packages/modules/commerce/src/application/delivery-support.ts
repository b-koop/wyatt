import { err, ok, type ExecutionContext } from '@wyatt/kernel';
import { fields, permitted, readId, readText } from './validation.ts';

export type AssignDeliverySupportOwnerInput = { orderReference: string; supportOwnerPrincipalId: string };
export type SubmitDeliverySupportRequestInput = { orderReference: string; requestReference: string; message: string };
export type DeliverySupportReceipt = { orderReference: string; requestReference: string; status: 'open' };
export type DeliverySupportRequest = DeliverySupportReceipt & { message: string; submittedAt: Date };

export interface DeliverySupportRepository {
  assign(context: ExecutionContext, input: AssignDeliverySupportOwnerInput): Promise<'assigned' | 'not_found' | 'conflict'>;
  submit(context: ExecutionContext, input: SubmitDeliverySupportRequestInput): Promise<
    'submitted' | 'not_found' | 'conflict' | 'support_owner_unassigned'
  >;
  readAssigned(context: ExecutionContext, requestReference: string): Promise<DeliverySupportRequest | undefined>;
}

export async function assignDeliverySupportOwner(context: ExecutionContext, input: unknown, repository: DeliverySupportRepository) {
  if (!permitted(context, 'commerce.delivery_support.assign')) return err({ code: 'forbidden' });
  const data = fields(input);
  const orderReference = readId(data.orderReference);
  const supportOwnerPrincipalId = readText(data.supportOwnerPrincipalId, 200);
  if (!orderReference || !supportOwnerPrincipalId) return err({ code: 'invalid_input' });

  const result = await repository.assign(context, { orderReference, supportOwnerPrincipalId });
  return result === 'assigned' ? ok(true as const) : err({ code: result });
}

export async function submitDeliverySupportRequest(context: ExecutionContext, input: unknown, repository: DeliverySupportRepository) {
  if (!permitted(context, 'commerce.delivery_support.request')) return err({ code: 'forbidden' });
  const data = fields(input);
  const orderReference = readId(data.orderReference);
  const requestReference = readId(data.requestReference);
  const message = typeof data.message === 'string' && data.message.length <= 4000 && !data.message.includes('\0')
    ? data.message.trim() : undefined;
  if (!orderReference || !requestReference || !message) return err({ code: 'invalid_input' });

  const result = await repository.submit(context, { orderReference, requestReference, message });
  if (result === 'submitted') return ok<DeliverySupportReceipt>({ orderReference, requestReference, status: 'open' });
  if (result === 'support_owner_unassigned') return err({ code: 'conflict', details: { reason: result } });
  return err({ code: result });
}

export async function getAssignedDeliverySupportRequest(context: ExecutionContext, input: unknown, repository: DeliverySupportRepository) {
  if (!permitted(context, 'commerce.delivery_support.review')) return err({ code: 'forbidden' });
  const requestReference = readId(fields(input).requestReference);
  if (!requestReference) return err({ code: 'invalid_input' });

  const request = await repository.readAssigned(context, requestReference);
  return request ? ok(request) : err({ code: 'not_found' });
}
