import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { PayrollTimeReconciliation, PreparedPayrollTime } from '../contracts.js';
import type { PayrollTimeReconciliationRepository } from '../application/payroll-time-reconciliation.js';

export class PostgresPayrollTimeReconciliationRepository implements PayrollTimeReconciliationRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async findApproved(context: ExecutionContext, periodStart: string, periodEnd: string): Promise<PreparedPayrollTime[]> {
    const result = await this.transaction.execute<{ workedShiftId: string; startedAt: string; endedAt: string; unpaidBreakMinutes: number }>(sql`
      WITH approved_shifts AS (
        SELECT shift.id AS "workedShiftId", COALESCE(correction.proposed_started_at, shift.started_at) AS "startedAt",
          COALESCE(correction.proposed_ended_at, shift.ended_at) AS "endedAt",
          COALESCE(correction.proposed_unpaid_break_minutes, shift.unpaid_break_minutes) AS "unpaidBreakMinutes"
        FROM timekeeping.worked_shifts shift
        JOIN timekeeping.worked_shift_reviews review
          ON review.organization_id = shift.organization_id AND review.worked_shift_id = shift.id AND review.decision = 'approved'
        LEFT JOIN LATERAL (
          SELECT proposed_started_at, proposed_ended_at, proposed_unpaid_break_minutes
          FROM timekeeping.worked_shift_correction_history
          WHERE organization_id = shift.organization_id AND worked_shift_id = shift.id AND event_type = 'approved'
          ORDER BY recorded_at DESC, event_id DESC
          LIMIT 1
        ) correction ON true
        WHERE shift.organization_id = ${context.organizationId}::uuid
      )
      SELECT * FROM approved_shifts
      WHERE ("startedAt"::timestamptz AT TIME ZONE 'UTC')::date BETWEEN ${periodStart}::date AND ${periodEnd}::date
      ORDER BY "workedShiftId"
    `);
    return result.rows.map(row => ({
      workedShiftId: row.workedShiftId,
      workedMilliseconds: Date.parse(row.endedAt) - Date.parse(row.startedAt) - row.unpaidBreakMinutes * 60_000,
    }));
  }

  async record(context: ExecutionContext, result: PayrollTimeReconciliation): Promise<boolean> {
    const inserted = await this.transaction.execute(sql`
      INSERT INTO timekeeping.payroll_time_reconciliations
        (organization_id, reconciliation_reference, snapshot, recorded_by, recorded_at)
      VALUES (${context.organizationId}::uuid, ${result.reconciliationReference}, ${JSON.stringify(result)}::jsonb,
        ${context.principal.id}, ${context.now})
      ON CONFLICT DO NOTHING
      RETURNING reconciliation_reference
    `);
    return inserted.rows.length > 0;
  }

  async find(context: ExecutionContext, reference: string): Promise<PayrollTimeReconciliation | undefined> {
    const result = await this.transaction.execute<{ snapshot: PayrollTimeReconciliation }>(sql`
      SELECT snapshot FROM timekeeping.payroll_time_reconciliations
      WHERE organization_id = ${context.organizationId}::uuid AND reconciliation_reference = ${reference}
    `);
    return result.rows[0]?.snapshot;
  }
}
