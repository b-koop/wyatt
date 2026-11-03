import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { EmployeeI9ReviewRecord, EmployeeI9ReviewRepository } from '../application/ports.ts';

interface EmployeeI9ReviewRow extends Record<string, unknown> {
  readonly organizationId: string;
  readonly employeeProfileId: string;
  readonly formI9Applies: boolean | null;
  readonly firstWorkDate: string | null;
  readonly expectedLastWorkDate: string | null;
  readonly section2Status: 'pending' | 'complete' | 'unknown';
  readonly section2CompletedAt: string | null;
  readonly recordedByPrincipalId: string;
  readonly recordedAt: Date;
}

export class PostgresEmployeeI9ReviewRepository implements EmployeeI9ReviewRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async save(record: EmployeeI9ReviewRecord): Promise<EmployeeI9ReviewRecord> {
    const result = await this.transaction.execute<EmployeeI9ReviewRow>(sql`
      INSERT INTO onboarding.employee_i9_reviews (
        organization_id, employee_profile_id, form_i9_applies, first_work_date,
        expected_last_work_date, section2_status, section2_completed_at,
        recorded_by_principal_id, recorded_at
      )
      VALUES (
        ${record.organizationId}::uuid, ${record.employeeProfileId}::uuid, ${record.formI9Applies},
        ${record.firstWorkDate}::date, ${record.expectedLastWorkDate}::date, ${record.section2Status},
        ${record.section2CompletedAt}::date, ${record.recordedByPrincipalId}, ${record.recordedAt}
      )
      ON CONFLICT (organization_id, employee_profile_id) DO UPDATE SET
        form_i9_applies = EXCLUDED.form_i9_applies,
        first_work_date = EXCLUDED.first_work_date,
        expected_last_work_date = EXCLUDED.expected_last_work_date,
        section2_status = EXCLUDED.section2_status,
        section2_completed_at = EXCLUDED.section2_completed_at,
        recorded_by_principal_id = EXCLUDED.recorded_by_principal_id,
        recorded_at = EXCLUDED.recorded_at
      RETURNING
        organization_id AS "organizationId", employee_profile_id AS "employeeProfileId",
        form_i9_applies AS "formI9Applies", first_work_date::text AS "firstWorkDate",
        expected_last_work_date::text AS "expectedLastWorkDate", section2_status AS "section2Status",
        section2_completed_at::text AS "section2CompletedAt",
        recorded_by_principal_id AS "recordedByPrincipalId", recorded_at AS "recordedAt"
    `);
    const row = result.rows[0];
    if (!row) throw new Error('Form I-9 review insert did not return its persisted row');
    return mapRecord(row);
  }

  async get(organizationId: OrganizationId, employeeProfileId: string): Promise<EmployeeI9ReviewRecord | undefined> {
    const result = await this.transaction.execute<EmployeeI9ReviewRow>(sql`
      SELECT
        organization_id AS "organizationId", employee_profile_id AS "employeeProfileId",
        form_i9_applies AS "formI9Applies", first_work_date::text AS "firstWorkDate",
        expected_last_work_date::text AS "expectedLastWorkDate", section2_status AS "section2Status",
        section2_completed_at::text AS "section2CompletedAt",
        recorded_by_principal_id AS "recordedByPrincipalId", recorded_at AS "recordedAt"
      FROM onboarding.employee_i9_reviews
      WHERE organization_id = ${organizationId}::uuid AND employee_profile_id = ${employeeProfileId}::uuid
    `);
    const row = result.rows[0];
    return row ? mapRecord(row) : undefined;
  }
}

function mapRecord(row: EmployeeI9ReviewRow): EmployeeI9ReviewRecord {
  return {
    organizationId: row.organizationId as OrganizationId,
    employeeProfileId: row.employeeProfileId,
    formI9Applies: row.formI9Applies,
    firstWorkDate: row.firstWorkDate,
    expectedLastWorkDate: row.expectedLastWorkDate,
    section2Status: row.section2Status,
    section2CompletedAt: row.section2CompletedAt,
    recordedByPrincipalId: row.recordedByPrincipalId as PrincipalId,
    recordedAt: row.recordedAt instanceof Date ? row.recordedAt : new Date(String(row.recordedAt)),
  };
}
