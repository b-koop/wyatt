import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { ReviewWorkedShiftInput, WorkedShiftReview } from '../contracts.js';
import type { WorkedShiftReviewRepository } from '../application/worked-shift-review.js';

export class PostgresWorkedShiftReviewRepository implements WorkedShiftReviewRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async record(context: ExecutionContext, input: ReviewWorkedShiftInput): Promise<WorkedShiftReview | undefined> {
    const reason = input.decision === 'returned' ? input.reason : null;
    const result = await this.transaction.execute(sql`
      INSERT INTO timekeeping.worked_shift_reviews
        (organization_id, worked_shift_id, reviewer_principal_id, decision, reason, reviewed_at)
      SELECT organization_id, id, ${context.principal.id}, ${input.decision}, ${reason}, ${context.now}
      FROM timekeeping.worked_shifts
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.workedShiftId}::uuid
        AND employee_principal_id <> ${context.principal.id}
      ON CONFLICT (organization_id, worked_shift_id) DO NOTHING
      RETURNING worked_shift_id
    `);
    if (!result.rows.length) return undefined;
    const review = { workedShiftId: input.workedShiftId, reviewedAt: context.now };
    return input.decision === 'returned'
      ? { ...review, decision: 'returned', reason: input.reason, nextAction: 'request_correction' }
      : { ...review, decision: 'approved' };
  }

  async getOwn(context: ExecutionContext, workedShiftId: string): Promise<WorkedShiftReview | undefined> {
    const result = await this.transaction.execute<{
      decision: WorkedShiftReview['decision'];
      reason: string | null;
      reviewed_at: Date;
    }>(sql`
      SELECT review.decision, review.reason, review.reviewed_at
      FROM timekeeping.worked_shift_reviews AS review
      JOIN timekeeping.worked_shifts AS shift
        ON shift.organization_id = review.organization_id AND shift.id = review.worked_shift_id
      WHERE review.organization_id = ${context.organizationId}::uuid
        AND review.worked_shift_id = ${workedShiftId}::uuid
        AND shift.employee_principal_id = ${context.principal.id}
    `);
    const row = result.rows[0];
    if (!row) return undefined;
    const reviewedAt = row.reviewed_at instanceof Date ? row.reviewed_at : new Date(row.reviewed_at);
    if (row.decision === 'returned' && row.reason !== null) {
      return { workedShiftId, reviewedAt, decision: 'returned', reason: row.reason, nextAction: 'request_correction' };
    }
    return { workedShiftId, reviewedAt, decision: 'approved' };
  }
}
