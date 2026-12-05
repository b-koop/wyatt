import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  ConfigureStartDateReminderInput, StartDateReminderDraft, StartDateReminderDraftRepository,
} from '../application/start-date-reminder-draft.ts';

export class PostgresStartDateReminderDraftRepository implements StartDateReminderDraftRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async create(context: ExecutionContext, input: ConfigureStartDateReminderInput) {
    const result = await this.transaction.execute<{ id: string }>(sql`
      INSERT INTO onboarding.start_date_reminder_drafts (organization_id, days_from_start, message, created_at, created_by)
      VALUES (${context.organizationId}::uuid, ${input.daysFromStart}, ${input.message}, ${context.now}, ${context.principal.id})
      RETURNING id
    `);
    return result.rows[0]!.id;
  }

  async find(context: ExecutionContext, id: string) {
    const result = await this.transaction.execute<StartDateReminderDraft>(sql`
      SELECT id, days_from_start AS "daysFromStart", message, 'employee_start_date' AS trigger,
        'employees_with_prepared_onboarding' AS "workerGroup", 'draft' AS status
      FROM onboarding.start_date_reminder_drafts
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${id}::uuid AND created_at <= ${context.now}
    `);
    return result.rows[0];
  }
}
