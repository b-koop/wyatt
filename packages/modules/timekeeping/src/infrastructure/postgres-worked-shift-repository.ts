import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext, OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { WorkedShift, RecordWorkedShiftInput } from '../contracts.js';
import type { WorkedShiftRepository } from '../application/ports.js';

import type { WorkedShiftTimeRepository } from '../application/worked-shift-time.js';

export class PostgresWorkedShiftRepository implements WorkedShiftRepository, WorkedShiftTimeRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async create(
    organizationId: OrganizationId,
    employeePrincipalId: PrincipalId,
    input: RecordWorkedShiftInput,
    recordedAt: Date,
  ): Promise<WorkedShift> {
    const result = await this.transaction.execute(sql`
      INSERT INTO timekeeping.worked_shifts (
        organization_id, id, employee_principal_id, started_at, ended_at,
        unpaid_break_minutes, status, recorded_at
      ) VALUES (
        ${organizationId}::uuid, ${randomUUID()}::uuid, ${employeePrincipalId},
        ${input.startedAt}, ${input.endedAt}, ${input.unpaidBreakMinutes ?? 0}, 'submitted', ${recordedAt}
      )
      RETURNING organization_id, id, employee_principal_id, started_at, ended_at,
        unpaid_break_minutes, status, recorded_at
    `);
    const row = result.rows[0];
    if (!row) throw new Error('Recorded worked shift was not returned by PostgreSQL');
    return {
      id: String(row.id),
      organizationId: String(row.organization_id) as OrganizationId,
      employeePrincipalId: String(row.employee_principal_id) as PrincipalId,
      startedAt: String(row.started_at),
      endedAt: String(row.ended_at),
      unpaidBreakMinutes: Number(row.unpaid_break_minutes),
      status: 'submitted',
      recordedAt: row.recorded_at instanceof Date ? row.recorded_at : new Date(String(row.recorded_at)),
    };
  }

  async confirmDisplayPolicy(context: ExecutionContext, timeZone: string): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      INSERT INTO timekeeping.shift_display_policies (organization_id, time_zone, confirmed_by, confirmed_at)
      VALUES (${context.organizationId}::uuid, ${timeZone}, ${context.principal.id}, ${context.now})
      ON CONFLICT DO NOTHING
      RETURNING organization_id
    `);
    return result.rows.length > 0;
  }

  async findOwnShiftTime(context: ExecutionContext, id: string) {
    const result = await this.transaction.execute<{
      timeZone: string; startedAt: string; endedAt: string; unpaidBreakMinutes: number;
    }>(sql`
      SELECT policy.time_zone AS "timeZone", shift.started_at AS "startedAt", shift.ended_at AS "endedAt",
        shift.unpaid_break_minutes AS "unpaidBreakMinutes"
      FROM timekeeping.worked_shifts shift
      JOIN timekeeping.shift_display_policies policy ON policy.organization_id = shift.organization_id
      WHERE shift.organization_id = ${context.organizationId}::uuid AND shift.id = ${id}::uuid
        AND shift.employee_principal_id = ${context.principal.id}
    `);
    const row = result.rows[0];
    return row && { ...row, startedAt: new Date(row.startedAt), endedAt: new Date(row.endedAt) };
  }
}
