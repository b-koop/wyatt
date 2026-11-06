import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { AssignedShift, PublishScheduleInput, PublishedSchedule } from '../contracts.js';
import type { PublishedScheduleReader, SchedulePublisher } from '../application/ports.js';

export class PostgresPublishedScheduleRepository implements PublishedScheduleReader, SchedulePublisher {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async findAssignedShifts(
    organizationId: OrganizationId,
    employeePrincipalId: PrincipalId,
    startDate: string,
    endDate: string,
  ): Promise<readonly AssignedShift[]> {
    const result = await this.transaction.execute(sql`
      SELECT id, label, starts_at_local_time, ends_at_local_time,
        to_char(effective_from, 'YYYY-MM-DD') AS effective_from,
        to_char(effective_through, 'YYYY-MM-DD') AS effective_through
      FROM timekeeping.published_shifts
      WHERE organization_id = ${organizationId}::uuid
        AND employee_principal_id = ${employeePrincipalId}
        AND status = 'published'
        AND effective_from <= ${endDate}::date
        AND effective_through >= ${startDate}::date
      ORDER BY effective_from, starts_at_local_time, id
    `);
    return result.rows.map((row) => ({
      id: String(row.id),
      label: String(row.label),
      startsAtLocalTime: String(row.starts_at_local_time),
      endsAtLocalTime: String(row.ends_at_local_time),
      effectiveFrom: String(row.effective_from),
      effectiveThrough: String(row.effective_through),
    }));
  }

  async publish(
    organizationId: OrganizationId,
    publishedByPrincipalId: PrincipalId,
    input: PublishScheduleInput,
    publishedAt: Date,
  ): Promise<PublishedSchedule> {
    const publicationId = randomUUID();
    const values = input.shifts.map((shift) => sql`(
      ${organizationId}::uuid, ${randomUUID()}::uuid, ${shift.employeePrincipalId},
      ${shift.label}, ${shift.startsAtLocalTime}, ${shift.endsAtLocalTime},
      ${shift.effectiveFrom}::date, ${shift.effectiveThrough}::date, 'published',
      ${publicationId}::uuid, ${publishedByPrincipalId}, ${publishedAt}
    )`);
    await this.transaction.execute(sql`
      INSERT INTO timekeeping.published_shifts (
        organization_id, id, employee_principal_id, label, starts_at_local_time,
        ends_at_local_time, effective_from, effective_through, status,
        publication_id, published_by_principal_id, published_at
      ) VALUES ${sql.join(values, sql`, `)}
    `);
    return {
      publicationId,
      publishedShiftCount: input.shifts.length,
      publishedByPrincipalId,
      publishedAt: new Date(publishedAt),
    };
  }
}
