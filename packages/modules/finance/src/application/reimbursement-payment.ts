import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { ReimbursementPaymentRejection, RecordReimbursementPaymentRejectionInput } from '../contracts.js';

export interface ReimbursementPaymentRepository {
  recordRejection(context: ExecutionContext, input: RecordReimbursementPaymentRejectionInput): Promise<boolean>;
  findRejection(context: ExecutionContext, claimId: string): Promise<ReimbursementPaymentRejection | undefined>;
}

function isClaimId(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
}

export async function recordReimbursementPaymentRejection(
  context: ExecutionContext,
  input: unknown,
  repository: ReimbursementPaymentRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('finance.reimbursement.payment.record')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { claimId, reason } = input as Record<string, unknown>;
  if (!isClaimId(claimId) || typeof reason !== 'string' || !reason.trim() || /[\u0000-\u001f\u007f]/.test(reason)) {
    return err({ code: 'invalid_input' });
  }
  const recorded = await repository.recordRejection(context, { claimId, reason: reason.trim() });
  return recorded ? ok(true) : err({ code: 'conflict' });
}

export async function getReimbursementPaymentException(
  context: ExecutionContext,
  input: unknown,
  repository: ReimbursementPaymentRepository,
): Promise<Result<ReimbursementPaymentRejection>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('finance.reimbursement.payment.read')) {
    return err({ code: 'forbidden' });
  }
  const claimId = input && typeof input === 'object' && 'claimId' in input ? input.claimId : undefined;
  if (!isClaimId(claimId)) return err({ code: 'invalid_input' });
  const exception = await repository.findRejection(context, claimId);
  return exception ? ok(exception) : err({ code: 'not_found' });
}
