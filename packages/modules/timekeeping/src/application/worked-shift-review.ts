import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { ReviewWorkedShiftInput, WorkedShiftReview } from '../contracts.js';

export interface WorkedShiftReviewRepository {
  record(context: ExecutionContext, input: ReviewWorkedShiftInput): Promise<WorkedShiftReview | undefined>;
  getOwn(context: ExecutionContext, workedShiftId: string): Promise<WorkedShiftReview | undefined>;
}

function readShiftId(input: unknown): string | undefined {
  const id = input && typeof input === 'object' && 'workedShiftId' in input ? input.workedShiftId : undefined;
  return typeof id === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id) ? id : undefined;
}

export async function reviewWorkedShift(
  context: ExecutionContext,
  input: unknown,
  repository: WorkedShiftReviewRepository,
): Promise<Result<WorkedShiftReview>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('timekeeping.shift.review')) {
    return err({ code: 'forbidden' });
  }
  const workedShiftId = readShiftId(input);
  if (!workedShiftId || !input || typeof input !== 'object' || !('decision' in input)) return err({ code: 'invalid_input' });
  const reason = 'reason' in input ? input.reason : undefined;
  let review: ReviewWorkedShiftInput;
  if (input.decision === 'approved' && reason === undefined) {
    review = { workedShiftId, decision: 'approved' };
  } else if (input.decision === 'returned' && typeof reason === 'string' && reason.trim() && !/[\u0000-\u001f\u007f]/.test(reason)) {
    review = { workedShiftId, decision: 'returned', reason: reason.trim() };
  } else {
    return err({ code: 'invalid_input' });
  }

  const result = await repository.record(context, review);
  return result ? ok(result) : err({ code: 'conflict' });
}

export async function getOwnWorkedShiftReview(
  context: ExecutionContext,
  input: unknown,
  repository: WorkedShiftReviewRepository,
): Promise<Result<WorkedShiftReview>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('timekeeping.shift.review.read.own')) {
    return err({ code: 'forbidden' });
  }
  const workedShiftId = readShiftId(input);
  if (!workedShiftId) return err({ code: 'invalid_input' });

  const result = await repository.getOwn(context, workedShiftId);
  return result ? ok(result) : err({ code: 'not_found' });
}
