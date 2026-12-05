import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  PayrollPaymentStatus, PayrollPaymentStatusRepository, RecordPayrollPaymentObservationInput,
} from '../application/payroll-payment-status.ts';

function approvedPayroll(context: ExecutionContext, payrollId: string) {
  return sql`review.organization_id = ${context.organizationId}::uuid AND review.payroll_id = ${payrollId}::uuid
    AND review.decision = 'approved' AND review.decided_at <= ${context.now}`;
}

type PaymentStatusRow = { payrollId: string } & (
  | { outcome: null; sourceReference: null; observedAt: null }
  | { outcome: 'completed' | 'unresolved'; sourceReference: string; observedAt: string | Date }
);

export class PostgresPayrollPaymentStatusRepository implements PayrollPaymentStatusRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async record(context: ExecutionContext, input: RecordPayrollPaymentObservationInput) {
    const result = await this.transaction.execute(sql`
      INSERT INTO finance.payroll_payment_observations
        (organization_id, payroll_id, outcome, source_reference, observed_at, observed_by)
      SELECT review.organization_id, review.payroll_id, ${input.outcome}, ${input.sourceReference}, ${context.now}, ${context.principal.id}
      FROM finance.payroll_result_reviews review
      WHERE ${approvedPayroll(context, input.payrollId)}
      ON CONFLICT (organization_id, payroll_id, outcome) DO NOTHING
      RETURNING outcome
    `);
    if (result.rows.length > 0) return true;
    const existing = await this.transaction.execute(sql`
      SELECT 1 FROM finance.payroll_payment_observations
      WHERE organization_id = ${context.organizationId}::uuid AND payroll_id = ${input.payrollId}::uuid
        AND outcome = ${input.outcome} AND source_reference = ${input.sourceReference} AND observed_at <= ${context.now}
    `);
    return existing.rows.length > 0;
  }

  async read(context: ExecutionContext, payrollId: string): Promise<PayrollPaymentStatus | undefined> {
    const result = await this.transaction.execute<PaymentStatusRow>(sql`
      SELECT review.payroll_id AS "payrollId", observation.outcome,
        observation.source_reference AS "sourceReference", observation.observed_at AS "observedAt"
      FROM finance.payroll_result_reviews review
      LEFT JOIN LATERAL (
        SELECT outcome, source_reference, observed_at
        FROM finance.payroll_payment_observations
        WHERE organization_id = review.organization_id AND payroll_id = review.payroll_id AND observed_at <= ${context.now}
        ORDER BY (outcome = 'completed') DESC LIMIT 1
      ) observation ON true
      WHERE ${approvedPayroll(context, payrollId)}
    `);
    const row = result.rows[0];
    if (!row) return undefined;
    if (row.outcome === null) return { payrollId: row.payrollId, status: 'pending' };
    return { payrollId: row.payrollId, status: row.outcome, sourceReference: row.sourceReference, observedAt: new Date(row.observedAt) };
  }
}
