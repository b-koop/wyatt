import { err, ok, type ExecutionContext } from '@wyatt/kernel';

export type RecordBillingCompletionInput = {
  completionId: string;
  orderReference: string;
  terms: string;
  evidenceReference: string;
};

export type BillingCompletion = RecordBillingCompletionInput & {
  readonly kind: 'delivery_completion';
  readonly status: 'pending_billing_review';
  readonly submittedAt: Date;
  readonly submittedBy: string;
};

export interface DeliveryBillingRepository {
  record(context: ExecutionContext, input: RecordBillingCompletionInput): Promise<boolean>;
  handoff(context: ExecutionContext, completionId: string): Promise<boolean>;
  read(context: ExecutionContext, completionId: string): Promise<BillingCompletion | undefined>;
}

function permitted(context: ExecutionContext, permission: string) {
  return context.principal.kind === 'user' && context.principal.permissions.includes(permission);
}

function fields(input: unknown) {
  return input && typeof input === 'object' ? input as Record<string, unknown> : {};
}

function readId(value: unknown) {
  return typeof value === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value) ? value : undefined;
}

function readText(value: unknown, maximumLength: number) {
  if (typeof value !== 'string' || value.length > maximumLength || value.includes('\0')) return undefined;
  return value.trim();
}

export async function recordBillingCompletion(context: ExecutionContext, input: unknown, repository: DeliveryBillingRepository) {
  if (!permitted(context, 'finance.delivery.record')) return err({ code: 'forbidden' });
  const data = fields(input);
  const completionId = readId(data.completionId);
  const orderReference = readText(data.orderReference, 200);
  const terms = readText(data.terms, 4000);
  const evidenceReference = readText(data.evidenceReference, 500);
  if (!completionId || !orderReference || !terms || !evidenceReference) return err({ code: 'invalid_input' });

  return await repository.record(context, { completionId, orderReference, terms, evidenceReference })
    ? ok(true as const) : err({ code: 'conflict' });
}

export async function handoffBillingCompletion(context: ExecutionContext, input: unknown, repository: DeliveryBillingRepository) {
  if (!permitted(context, 'finance.delivery.handoff')) return err({ code: 'forbidden' });
  const completionId = readId(fields(input).completionId);
  if (!completionId) return err({ code: 'invalid_input' });

  return await repository.handoff(context, completionId)
    ? ok(true as const) : err({ code: 'not_found' });
}

export async function getBillingCompletion(context: ExecutionContext, input: unknown, repository: DeliveryBillingRepository) {
  if (!permitted(context, 'finance.delivery.review')) return err({ code: 'forbidden' });
  const completionId = readId(fields(input).completionId);
  if (!completionId) return err({ code: 'invalid_input' });

  const completion = await repository.read(context, completionId);
  return completion ? ok(completion) : err({ code: 'not_found' });
}
