import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { StaffingMeasure, StaffingReportReader } from '../application/staffing-report.ts';

import type { TeamPlanningReportReader } from '../application/team-planning-report.ts';
import type { OccupationStaffingReportReader } from '../application/occupation-staffing-report.ts';

const measureTables = {
  employee_profile_count: sql`workforce.employee_profiles`,
  recorded_position_count: sql`workforce.positions`,
};

export class PostgresStaffingReportReader implements StaffingReportReader, OccupationStaffingReportReader, TeamPlanningReportReader {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async count(context: ExecutionContext, measure: StaffingMeasure) {
    const result = await this.transaction.execute<{ count: string }>(sql`
      SELECT count(*)::text AS count FROM ${measureTables[measure]}
      WHERE organization_id = ${context.organizationId}::uuid
    `);
    return Number(result.rows[0]!.count);
  }

  async countByOccupation(context: ExecutionContext) {
    const result = await this.transaction.execute<{ occupation: string; count: string }>(sql`
      SELECT occupation, count(*)::text AS count FROM workforce.employee_profiles
      WHERE organization_id = ${context.organizationId}::uuid
      GROUP BY occupation
      ORDER BY occupation
    `);
    return result.rows.map(({ occupation, count }) => ({ occupation, employeeProfileCount: Number(count) }));
  }

  async countManagedProfiles(context: ExecutionContext) {
    const snapshotDate = context.now.toISOString().slice(0, 10);
    const result = await this.transaction.execute<{ count: string }>(sql`
      SELECT count(*)::text AS count FROM workforce.employee_profiles profile
      LEFT JOIN LATERAL (
        SELECT manager_id FROM workforce.future_employee_assignments
        WHERE organization_id = profile.organization_id AND profile_id = profile.id
          AND effective_date <= ${snapshotDate}::date AND recorded_at <= ${context.now}
        ORDER BY effective_date DESC, recorded_at DESC, id DESC LIMIT 1
      ) assignment ON true
      WHERE profile.organization_id = ${context.organizationId}::uuid
        AND coalesce(assignment.manager_id, profile.manager_id) = ${context.principal.id}
    `);
    return Number(result.rows[0]!.count);
  }
}
