import { err, ok, type ExecutionContext } from '@wyatt/kernel';

export type RecordPayrollResultReviewInput = { payrollId: string; resultReference: string };
export type DecidePayrollResultInput = { payrollId: string; decision: 'approved' | 'declined' };
export type PayrollResultReview = RecordPayrollResultReviewInput & {
  reviewedBy: string;
  reviewedAt: Date;
  decision: { outcome: DecidePayrollResultInput['decision']; decidedBy: string; decidedAt: Date } | null;
};

export interface PayrollResultReviewRepository {
  record(context: ExecutionContext, input: RecordPayrollResultReviewInput): Promise<void>;
  decide(context: ExecutionContext, input: DecidePayrollResultInput): Promise<boolean>;
  read(context: ExecutionContext, payrollId: string): Promise<PayrollResultReview | undefined>;
}

function fields(input: unknown) {
  return input && typeof input === 'object' ? input as Record<string, unknown> : {};
}

function readId(value: unknown) {
  return typeof value === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value) ? value : undefined;
}

function permitted(context: ExecutionContext, permission: string) {
  return context.principal.kind === 'user' && context.principal.permissions.includes(permission);
}

export async function recordPayrollResultReview(context: ExecutionContext, input: unknown, repository: PayrollResultReviewRepository) {
  if (!permitted(context, 'finance.payroll.results.review')) return err({ code: 'forbidden' });
  const data = fields(input);
  const payrollId = readId(data.payrollId);
  const { resultReference } = data;
  if (!payrollId || typeof resultReference !== 'string' || !resultReference.trim()
    || resultReference.length > 200 || resultReference.includes('\0')) return err({ code: 'invalid_input' });
  const reference = resultReference.trim();
  await repository.record(context, { payrollId, resultReference: reference });
  const review = await repository.read(context, payrollId);
  return review?.resultReference === reference && review.reviewedBy === context.principal.id
    ? ok(true as const) : err({ code: 'conflict' });
}

export async function decidePayrollResult(context: ExecutionContext, input: unknown, repository: PayrollResultReviewRepository) {
  if (!permitted(context, 'finance.payroll.results.decide')) return err({ code: 'forbidden' });
  const data = fields(input);
  const payrollId = readId(data.payrollId);
  const { decision } = data;
  if (!payrollId || (decision !== 'approved' && decision !== 'declined')) return err({ code: 'invalid_input' });
  return await repository.decide(context, { payrollId, decision }) ? ok(true as const) : err({ code: 'conflict' });
}

export async function getPayrollResultReview(context: ExecutionContext, input: unknown, repository: PayrollResultReviewRepository) {
  if (!permitted(context, 'finance.payroll.results.read')) return err({ code: 'forbidden' });
  const payrollId = readId(fields(input).payrollId);
  if (!payrollId) return err({ code: 'invalid_input' });
  const review = await repository.read(context, payrollId);
  return review ? ok(review) : err({ code: 'not_found' });
}
