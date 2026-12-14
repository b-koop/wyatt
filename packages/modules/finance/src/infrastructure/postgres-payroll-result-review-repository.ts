import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  DecidePayrollResultInput, PayrollResultReview, PayrollResultReviewRepository, RecordPayrollResultReviewInput,
} from '../application/payroll-result-review.ts';

type ReviewRow = Omit<PayrollResultReview, 'decision' | 'reviewedAt'> & { reviewedAt: string | Date } & (
  | { outcome: null; decidedBy: null; decidedAt: null }
  | { outcome: DecidePayrollResultInput['decision']; decidedBy: string; decidedAt: string | Date }
);

export class PostgresPayrollResultReviewRepository implements PayrollResultReviewRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async record(context: ExecutionContext, input: RecordPayrollResultReviewInput) {
    await this.transaction.execute(sql`
      INSERT INTO finance.payroll_result_reviews (organization_id, payroll_id, result_reference, reviewed_by, reviewed_at)
      VALUES (${context.organizationId}::uuid, ${input.payrollId}::uuid, ${input.resultReference}, ${context.principal.id}, ${context.now})
      ON CONFLICT (organization_id, payroll_id) DO NOTHING
    `);
  }

  async decide(context: ExecutionContext, input: DecidePayrollResultInput) {
    const result = await this.transaction.execute(sql`
      UPDATE finance.payroll_result_reviews
      SET decision = ${input.decision}, decided_by = ${context.principal.id}, decided_at = coalesce(decided_at, ${context.now})
      WHERE organization_id = ${context.organizationId}::uuid AND payroll_id = ${input.payrollId}::uuid
        AND reviewed_at <= ${context.now} AND reviewed_by <> ${context.principal.id}
        AND (decision IS NULL OR (decision = ${input.decision}
          AND decided_by = ${context.principal.id} AND decided_at <= ${context.now}))
      RETURNING payroll_id
    `);
    return result.rows.length > 0;
  }

  async read(context: ExecutionContext, payrollId: string): Promise<PayrollResultReview | undefined> {
    const result = await this.transaction.execute<ReviewRow>(sql`
      SELECT payroll_id AS "payrollId", result_reference AS "resultReference", reviewed_by AS "reviewedBy",
        reviewed_at AS "reviewedAt", CASE WHEN decided_at <= ${context.now} THEN decision END AS outcome,
        CASE WHEN decided_at <= ${context.now} THEN decided_by END AS "decidedBy",
        CASE WHEN decided_at <= ${context.now} THEN decided_at END AS "decidedAt"
      FROM finance.payroll_result_reviews
      WHERE organization_id = ${context.organizationId}::uuid AND payroll_id = ${payrollId}::uuid
        AND reviewed_at <= ${context.now}
    `);
    const row = result.rows[0];
    if (!row) return undefined;
    const { outcome, decidedBy, decidedAt, reviewedAt, ...review } = row;
    return {
      ...review, reviewedAt: new Date(reviewedAt),
      decision: outcome === null ? null : { outcome, decidedBy, decidedAt: new Date(decidedAt) },
    };
  }
}
