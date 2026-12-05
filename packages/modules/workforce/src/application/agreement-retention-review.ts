import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import { isDateOnly } from '../domain/employee-profile-status.ts';

export type ScheduleAgreementRetentionInput = {
  readonly documentId: string;
  readonly reviewOn: string;
  readonly policyReference: string;
  readonly preservation: 'required' | 'not_specified';
};

export type AgreementRetentionReview = ScheduleAgreementRetentionInput & {
  readonly status: 'not_due' | 'disposition_review_required';
  readonly legalHold: 'requires_assessment';
  readonly deletion: 'requires_authorization';
};

export interface AgreementRetentionRepository {
  schedule(context: ExecutionContext, input: ScheduleAgreementRetentionInput): Promise<boolean>;
  find(context: ExecutionContext, documentId: string): Promise<ScheduleAgreementRetentionInput | undefined>;
}

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function scheduleAgreementRetention(
  context: ExecutionContext,
  input: unknown,
  repository: AgreementRetentionRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.agreement_retention.schedule')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { documentId, reviewOn, policyReference, preservation } = input as Record<string, unknown>;
  if (typeof documentId !== 'string' || !UUID.test(documentId)
    || typeof reviewOn !== 'string' || reviewOn.startsWith('0000') || !isDateOnly(reviewOn)
    || typeof policyReference !== 'string' || !policyReference.trim() || policyReference.length > 1000 || policyReference.includes('\0')
    || (preservation !== 'required' && preservation !== 'not_specified')) {
    return err({ code: 'invalid_input' });
  }
  const scheduled = await repository.schedule(context, { documentId, reviewOn, policyReference: policyReference.trim(), preservation });
  return scheduled ? ok(true) : err({ code: 'not_found' });
}

export async function reviewAgreementRetention(
  context: ExecutionContext,
  input: unknown,
  repository: AgreementRetentionRepository,
): Promise<Result<AgreementRetentionReview>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.agreement_retention.review')) {
    return err({ code: 'forbidden' });
  }
  const id = input && typeof input === 'object' && 'documentId' in input ? input.documentId : undefined;
  if (typeof id !== 'string' || !UUID.test(id)) return err({ code: 'invalid_input' });
  const schedule = await repository.find(context, id);
  if (!schedule) return err({ code: 'not_found' });
  const today = context.now.toISOString().slice(0, 10);
  return ok({
    ...schedule,
    status: schedule.reviewOn <= today ? 'disposition_review_required' : 'not_due',
    legalHold: 'requires_assessment',
    deletion: 'requires_authorization',
  });
}
