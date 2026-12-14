import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { OwnHolidayCalendar, RecordPublicHolidayInput, ReviewOwnScheduleInput } from '../contracts.js';
import type { HolidayCalendarRepository } from '../application/holiday-calendar.js';

export class PostgresHolidayCalendarRepository implements HolidayCalendarRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async record(context: ExecutionContext, input: RecordPublicHolidayInput): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      INSERT INTO timekeeping.public_holidays
        (organization_id, holiday_date, label, affects_scheduled_work, recorded_by, recorded_at)
      VALUES (${context.organizationId}::uuid, ${input.date}::date, ${input.label}, ${input.affectsScheduledWork},
        ${context.principal.id}, ${context.now})
      ON CONFLICT DO NOTHING
      RETURNING holiday_date
    `);
    return result.rows.length > 0;
  }

  async listOwn(context: ExecutionContext, input: ReviewOwnScheduleInput): Promise<OwnHolidayCalendar['holidays']> {
    const result = await this.transaction.execute<{ date: string; label: string; affectsSchedule: boolean }>(sql`
      SELECT to_char(holiday.holiday_date, 'YYYY-MM-DD') AS date, holiday.label,
        holiday.affects_scheduled_work AND EXISTS (
          SELECT 1 FROM timekeeping.published_shifts shift
          WHERE shift.organization_id = holiday.organization_id AND shift.employee_principal_id = ${context.principal.id}
            AND shift.status = 'published'
            AND (
              holiday.holiday_date BETWEEN shift.effective_from AND shift.effective_through
              OR (
                shift.ends_at_local_time < shift.starts_at_local_time AND shift.ends_at_local_time > '00:00'
                AND holiday.holiday_date - 1 BETWEEN shift.effective_from AND shift.effective_through
              )
            )
        ) AS "affectsSchedule"
      FROM timekeeping.public_holidays holiday
      WHERE holiday.organization_id = ${context.organizationId}::uuid
        AND holiday.holiday_date BETWEEN ${input.startDate}::date AND ${input.endDate}::date
      ORDER BY holiday.holiday_date
    `);
    return result.rows;
  }
}
