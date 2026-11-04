import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { DocumentTimeRecordExceptionInput, TimeRecordExceptionNextAction } from '../contracts.js';
import type { CreateTimeRecordExceptionOutcome, TimeRecordExceptionDocumenter } from '../application/ports.js';

export class PostgresTimeRecordExceptionRepository implements TimeRecordExceptionDocumenter {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async create(
    organizationId: OrganizationId,
    recordedByPrincipalId: PrincipalId,
    input: DocumentTimeRecordExceptionInput,
    recordedAt: Date,
  ): Promise<CreateTimeRecordExceptionOutcome> {
    const noteId = randomUUID();
    const result = input.issue === 'missing_clock_out' || input.issue === 'missing_time_record'
      ? await this.transaction.execute(sql`
          INSERT INTO timekeeping.time_record_exception_notes (
            organization_id, id, schedule_shift_id, employee_principal_id,
            issue, description, next_action, recorded_by_principal_id, recorded_at
          )
          SELECT ${organizationId}::uuid, ${noteId}::uuid, shift.id, shift.employee_principal_id,
            ${input.issue}, ${input.description}, ${input.nextAction}, ${recordedByPrincipalId}, ${recordedAt}
          FROM timekeeping.published_shifts AS shift
          WHERE shift.organization_id = ${organizationId}::uuid
            AND shift.id = ${input.scheduleShiftId}::uuid
          RETURNING id, schedule_shift_id, worked_shift_id, first_worked_shift_id, second_worked_shift_id,
            employee_principal_id, issue, description, next_action, recorded_by_principal_id, recorded_at
        `)
      : input.issue === 'late_submitted_hours' || input.issue === 'shift_differs_from_schedule'
        ? await this.transaction.execute(sql`
            INSERT INTO timekeeping.time_record_exception_notes (
              organization_id, id, schedule_shift_id, worked_shift_id, employee_principal_id,
              issue, description, next_action, recorded_by_principal_id, recorded_at
            )
            SELECT ${organizationId}::uuid, ${noteId}::uuid,
              ${input.issue === 'shift_differs_from_schedule' ? input.scheduleShiftId : null}::uuid,
              worked.id, worked.employee_principal_id, ${input.issue}, ${input.description}, ${input.nextAction},
              ${recordedByPrincipalId}, ${recordedAt}
            FROM timekeeping.worked_shifts AS worked
            ${input.issue === 'shift_differs_from_schedule' ? sql`
              INNER JOIN timekeeping.published_shifts AS scheduled
                ON scheduled.organization_id = worked.organization_id
                AND scheduled.id = ${input.scheduleShiftId}::uuid
                AND scheduled.employee_principal_id = worked.employee_principal_id
            ` : sql``}
            WHERE worked.organization_id = ${organizationId}::uuid
              AND worked.id = ${input.workedShiftId}::uuid
            RETURNING id, schedule_shift_id, worked_shift_id, first_worked_shift_id, second_worked_shift_id,
              employee_principal_id, issue, description, next_action, recorded_by_principal_id, recorded_at
          `)
        : await this.transaction.execute(sql`
            WITH valid_pair AS (
              SELECT employee_principal_id
              FROM timekeeping.worked_shifts
              WHERE organization_id = ${organizationId}::uuid
                AND id IN (${input.workedShiftIds[0]}::uuid, ${input.workedShiftIds[1]}::uuid)
              GROUP BY employee_principal_id
              HAVING COUNT(*) = 2
            )
            INSERT INTO timekeeping.time_record_exception_notes (
              organization_id, id, schedule_shift_id, first_worked_shift_id, second_worked_shift_id,
              employee_principal_id, issue, description, next_action, recorded_by_principal_id, recorded_at
            )
            SELECT ${organizationId}::uuid, ${noteId}::uuid, NULL,
              ${input.workedShiftIds[0]}::uuid, ${input.workedShiftIds[1]}::uuid,
              valid_pair.employee_principal_id, ${input.issue}, ${input.description}, ${input.nextAction},
              ${recordedByPrincipalId}, ${recordedAt}
            FROM valid_pair
            RETURNING id, schedule_shift_id, worked_shift_id, first_worked_shift_id, second_worked_shift_id,
              employee_principal_id, issue, description, next_action, recorded_by_principal_id, recorded_at
          `);
    const row = result.rows[0];
    if (!row) return { kind: 'not_found' };

    const common = {
      id: String(row.id),
      employeePrincipalId: String(row.employee_principal_id) as PrincipalId,
      description: String(row.description),
      nextAction: String(row.next_action) as TimeRecordExceptionNextAction,
      recordedByPrincipalId: String(row.recorded_by_principal_id) as PrincipalId,
      recordedAt: new Date(row.recorded_at as Date | string),
    };
    if (input.issue === 'missing_clock_out' || input.issue === 'missing_time_record') {
      return {
        kind: 'created',
        note: {
          ...common,
          issue: input.issue,
          scheduleShiftId: String(row.schedule_shift_id),
        },
      };
    }
    if (input.issue === 'late_submitted_hours') {
      return {
        kind: 'created',
        note: { ...common, issue: input.issue, workedShiftId: String(row.worked_shift_id) },
      };
    }
    if (input.issue === 'shift_differs_from_schedule') {
      return {
        kind: 'created',
        note: {
          ...common,
          issue: input.issue,
          workedShiftId: String(row.worked_shift_id),
          scheduleShiftId: String(row.schedule_shift_id),
        },
      };
    }
    return {
      kind: 'created',
      note: {
        ...common,
        issue: 'duplicate_punch',
        workedShiftIds: [
          String(row.first_worked_shift_id),
          String(row.second_worked_shift_id),
        ],
      },
    };
  }
}
