import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { DocumentTimeRecordExceptionInput, TimeRecordExceptionIssue, TimeRecordExceptionNextAction, TimeRecordExceptionNote } from '../contracts.js';
import type { CreateTimeRecordExceptionOutcome, TimeRecordExceptionDocumenter } from '../application/ports.js';

export class PostgresTimeRecordExceptionRepository implements TimeRecordExceptionDocumenter {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async create(
    organizationId: OrganizationId,
    recordedByPrincipalId: PrincipalId,
    input: DocumentTimeRecordExceptionInput,
    recordedAt: Date,
  ): Promise<CreateTimeRecordExceptionOutcome> {
    const result = await this.transaction.execute(sql`
      INSERT INTO timekeeping.time_record_exception_notes (
        organization_id, id, schedule_shift_id, employee_principal_id,
        issue, description, next_action, recorded_by_principal_id, recorded_at
      )
      SELECT
        ${organizationId}::uuid, ${randomUUID()}::uuid, shift.id, shift.employee_principal_id,
        ${input.issue}, ${input.description}, ${input.nextAction}, ${recordedByPrincipalId}, ${recordedAt}
      FROM timekeeping.published_shifts AS shift
      WHERE shift.organization_id = ${organizationId}::uuid
        AND shift.id = ${input.scheduleShiftId}::uuid
      RETURNING id, schedule_shift_id, employee_principal_id, issue, description,
        next_action, recorded_by_principal_id, recorded_at
    `);
    const row = result.rows[0];
    if (!row) return { kind: 'not_found' };

    return {
      kind: 'created',
      note: {
        id: String(row.id),
        scheduleShiftId: String(row.schedule_shift_id),
        employeePrincipalId: String(row.employee_principal_id) as PrincipalId,
        issue: String(row.issue) as TimeRecordExceptionIssue,
        description: String(row.description),
        nextAction: String(row.next_action) as TimeRecordExceptionNextAction,
        recordedByPrincipalId: String(row.recorded_by_principal_id) as PrincipalId,
        recordedAt: new Date(row.recorded_at as Date | string),
      },
    };
  }
}
