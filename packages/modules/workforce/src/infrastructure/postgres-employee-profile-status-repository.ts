import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { EmployeeProfileStatus, EmployeeProfileStatusTransition } from '../domain/employee-profile-status.ts';
import type {
  EmployeeProfileStatusChange,
  EmployeeProfileStatusChangeRepository,
} from '../application/employee-profile-status-change.ts';

interface EmployeeProfileStatusRow extends Record<string, unknown> {
  readonly employmentStatus: EmployeeProfileStatus | null;
}

interface EmployeeProfileStatusChangeRow extends Record<string, unknown> {
  readonly id: string;
  readonly profileId: string;
  readonly previousStatus: 'active';
  readonly status: 'ended';
  readonly effectiveDate: string;
  readonly recordedAt: Date | string;
  readonly decisionDate: string | null;
  readonly affectedAssignmentIds: string[] | null;
}

export class PostgresEmployeeProfileStatusRepository implements EmployeeProfileStatusChangeRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async getStatusForUpdate(
    organizationId: ExecutionContext['organizationId'],
    profileId: string,
  ): Promise<EmployeeProfileStatus | null | undefined> {
    const result = await this.transaction.execute<EmployeeProfileStatusRow>(sql`
      SELECT employment_status AS "employmentStatus"
      FROM workforce.employee_profiles
      WHERE organization_id = ${organizationId} AND id = ${profileId}
      FOR UPDATE
    `);
    return result.rows[0]?.employmentStatus;
  }

  async record(
    organizationId: ExecutionContext['organizationId'],
    profileId: string,
    transition: EmployeeProfileStatusTransition,
    recordedAt: Date,
    decisionDate?: string,
  ): Promise<EmployeeProfileStatusChange | undefined> {
    const updatedProfile = await this.transaction.execute<{ readonly id: string }>(sql`
      UPDATE workforce.employee_profiles
      SET employment_status = ${transition.status},
          employment_status_effective_date = ${transition.effectiveDate}::date
      WHERE organization_id = ${organizationId}
        AND id = ${profileId}
        AND employment_status = ${transition.previousStatus}
      RETURNING id
    `);
    if (!updatedProfile.rows[0]) return undefined;

    const inserted = await this.transaction.execute<EmployeeProfileStatusChangeRow>(sql`
      INSERT INTO workforce.employee_profile_status_history (
        organization_id, profile_id, previous_status, status, effective_date, recorded_at, decision_date, affected_assignment_ids
      )
      VALUES (
        ${organizationId}, ${profileId}, ${transition.previousStatus}, ${transition.status},
        ${transition.effectiveDate}::date, ${recordedAt}, ${decisionDate ?? null}::date,
        CASE WHEN ${decisionDate ?? null}::date IS NOT NULL THEN ARRAY(
          SELECT assignment.id
          FROM workforce.future_employee_assignments assignment
          WHERE assignment.organization_id = ${organizationId} AND assignment.profile_id = ${profileId}
            AND assignment.effective_date >= ${transition.effectiveDate}::date
          ORDER BY assignment.effective_date, assignment.id
        ) END
      )
      RETURNING
        id, profile_id AS "profileId", previous_status AS "previousStatus", status,
        effective_date::text AS "effectiveDate", recorded_at AS "recordedAt",
        decision_date::text AS "decisionDate", affected_assignment_ids AS "affectedAssignmentIds"
    `);
    const row = inserted.rows[0];
    if (!row) throw new Error('Employee profile status history insert returned no row');
    return toStatusChange(row);
  }

  async listHistory(
    organizationId: ExecutionContext['organizationId'],
    profileId: string,
  ): Promise<readonly EmployeeProfileStatusChange[]> {
    const result = await this.transaction.execute<EmployeeProfileStatusChangeRow>(sql`
      SELECT
        id, profile_id AS "profileId", previous_status AS "previousStatus", status,
        effective_date::text AS "effectiveDate", recorded_at AS "recordedAt",
        decision_date::text AS "decisionDate", affected_assignment_ids AS "affectedAssignmentIds"
      FROM workforce.employee_profile_status_history
      WHERE organization_id = ${organizationId} AND profile_id = ${profileId}
      ORDER BY recorded_at, id
    `);
    return result.rows.map(toStatusChange);
  }
}

function toStatusChange(row: EmployeeProfileStatusChangeRow): EmployeeProfileStatusChange {
  const { decisionDate, affectedAssignmentIds, recordedAt, ...change } = row;
  return {
    ...change,
    recordedAt: new Date(recordedAt),
    ...(decisionDate === null ? {} : { decisionDate, affectedAssignmentIds: affectedAssignmentIds ?? [] }),
  };
}
