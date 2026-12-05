import { err, ok, type ExecutionContext } from '@wyatt/kernel';
import { fields, permitted, readId, readText } from './validation.ts';

export type AssignDeliverySupportOwnerInput = { orderReference: string; supportOwnerPrincipalId: string };
export type SubmitDeliverySupportRequestInput = { orderReference: string; requestReference: string; message: string };
export type DeliverySupportReceipt = { orderReference: string; requestReference: string; status: 'open' };
export type DeliverySupportRequest = Omit<DeliverySupportReceipt, 'status'> & {
  status: 'open' | 'escalated';
  message: string;
  submittedAt: Date;
};
export type RecordDeliverySupportResponseCommitmentInput = {
  requestReference: string;
  responseDueAt: Date;
  reviewerPrincipalId: string;
  nextUpdateWithinMinutes: number;
};
export type DeliverySupportEscalationReceipt = Omit<DeliverySupportReceipt, 'status'> & {
  status: 'escalated';
  nextUpdateAt: Date;
};
export type DeliverySupportEscalation = DeliverySupportEscalationReceipt & { message: string; escalatedAt: Date };
export type DeliverySupportStatus = Omit<DeliverySupportReceipt, 'status'> & {
  status: DeliverySupportRequest['status'];
  responseDueAt: Date | null;
  nextUpdateAt: Date | null;
};

export interface DeliverySupportRepository {
  assign(context: ExecutionContext, input: AssignDeliverySupportOwnerInput): Promise<'assigned' | 'not_found' | 'conflict'>;
  submit(context: ExecutionContext, input: SubmitDeliverySupportRequestInput): Promise<
    'submitted' | 'not_found' | 'conflict' | 'support_owner_unassigned'
  >;
  readAssigned(context: ExecutionContext, requestReference: string): Promise<DeliverySupportRequest | undefined>;
  recordResponseCommitment(context: ExecutionContext, input: RecordDeliverySupportResponseCommitmentInput):
    Promise<'recorded' | 'not_found' | 'conflict' | 'invalid_input'>;
  escalate(context: ExecutionContext, requestReference: string): Promise<
    DeliverySupportEscalationReceipt | 'not_found' | 'conflict' | 'response_deadline_not_passed' | 'response_commitment_missing'
  >;
  readAssignedEscalation(context: ExecutionContext, requestReference: string): Promise<DeliverySupportEscalation | undefined>;
  readOwnStatus(context: ExecutionContext, requestReference: string): Promise<DeliverySupportStatus | undefined>;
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


export async function recordDeliverySupportResponseCommitment(context: ExecutionContext, input: unknown, repository: DeliverySupportRepository) {
  if (!permitted(context, 'commerce.delivery_support.commit_response')) return err({ code: 'forbidden' });
  const data = fields(input);
  const requestReference = readId(data.requestReference);
  const reviewerPrincipalId = readText(data.reviewerPrincipalId, 200);
  const { responseDueAt, nextUpdateWithinMinutes } = data;
  if (!requestReference || !reviewerPrincipalId || !(responseDueAt instanceof Date) || !Number.isFinite(responseDueAt.getTime())
    || typeof nextUpdateWithinMinutes !== 'number' || !Number.isInteger(nextUpdateWithinMinutes)
    || nextUpdateWithinMinutes < 1 || nextUpdateWithinMinutes > 2_147_483_647) {
    return err({ code: 'invalid_input' });
  }

  const result = await repository.recordResponseCommitment(context, { requestReference, reviewerPrincipalId, responseDueAt, nextUpdateWithinMinutes });
  return result === 'recorded' ? ok(true as const) : err({ code: result });
}

export async function escalateDeliverySupportRequest(context: ExecutionContext, input: unknown, repository: DeliverySupportRepository) {
  if (!permitted(context, 'commerce.delivery_support.request')) return err({ code: 'forbidden' });
  const requestReference = readId(fields(input).requestReference);
  if (!requestReference) return err({ code: 'invalid_input' });

  const result = await repository.escalate(context, requestReference);
  if (result === 'not_found' || result === 'conflict') return err({ code: result });
  return typeof result === 'string' ? err({ code: 'conflict', details: { reason: result } }) : ok(result);
}

export async function getAssignedDeliverySupportEscalation(context: ExecutionContext, input: unknown, repository: DeliverySupportRepository) {
  if (!permitted(context, 'commerce.delivery_support.escalation.review')) return err({ code: 'forbidden' });
  const requestReference = readId(fields(input).requestReference);
  if (!requestReference) return err({ code: 'invalid_input' });

  const escalation = await repository.readAssignedEscalation(context, requestReference);
  return escalation ? ok(escalation) : err({ code: 'not_found' });
}

export async function getOwnDeliverySupportStatus(context: ExecutionContext, input: unknown, repository: DeliverySupportRepository) {
  if (!permitted(context, 'commerce.delivery_support.request')) return err({ code: 'forbidden' });
  const requestReference = readId(fields(input).requestReference);
  if (!requestReference) return err({ code: 'invalid_input' });

  const status = await repository.readOwnStatus(context, requestReference);
  return status ? ok(status) : err({ code: 'not_found' });
}
