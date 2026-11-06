import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { WorkedShift, RecordWorkedShiftInput } from '../contracts.js';
import type { WorkedShiftRepository } from '../application/ports.js';

export class PostgresWorkedShiftRepository implements WorkedShiftRepository {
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
}
