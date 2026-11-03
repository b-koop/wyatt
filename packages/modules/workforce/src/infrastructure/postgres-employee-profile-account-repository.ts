import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type {
  EmployeeProfileAccountLink,
  EmployeeProfileAccountLinkAttempt,
  EmployeeProfileAccountLinkRepository,
} from '../application/link-employee-profile-account.ts';

interface EmployeeProfileAccountLinkRow extends Record<string, unknown> {
  readonly organizationId: string;
  readonly employeeProfileId: string;
  readonly employeePrincipalId: string;
  readonly linkedByPrincipalId: string;
  readonly linkedAt: Date;
}

export class PostgresEmployeeProfileAccountRepository implements EmployeeProfileAccountLinkRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async link(record: EmployeeProfileAccountLink): Promise<EmployeeProfileAccountLinkAttempt> {
    const inserted = await this.transaction.execute<EmployeeProfileAccountLinkRow>(sql`
      INSERT INTO workforce.employee_profile_account_links (
        organization_id, employee_profile_id, employee_principal_id, linked_by_principal_id, linked_at
      )
      SELECT
        ${record.organizationId}::uuid, profile.id, ${record.employeePrincipalId},
        ${record.linkedByPrincipalId}, ${record.linkedAt}
      FROM workforce.employee_profiles AS profile
      WHERE profile.organization_id = ${record.organizationId}::uuid
        AND profile.id = ${record.employeeProfileId}::uuid
      ON CONFLICT DO NOTHING
      RETURNING
        organization_id AS "organizationId", employee_profile_id AS "employeeProfileId",
        employee_principal_id AS "employeePrincipalId", linked_by_principal_id AS "linkedByPrincipalId",
        linked_at AS "linkedAt"
    `);
    const row = inserted.rows[0];
    if (row) return { status: 'linked', value: mapLink(row) };

    const profile = await this.transaction.execute<{ readonly exists: boolean }>(sql`
      SELECT EXISTS (
        SELECT 1 FROM workforce.employee_profiles
        WHERE organization_id = ${record.organizationId}::uuid AND id = ${record.employeeProfileId}::uuid
      ) AS "exists"
    `);
    return profile.rows[0]?.exists ? { status: 'conflict' } : { status: 'profile_not_found' };
  }
}

function mapLink(row: EmployeeProfileAccountLinkRow): EmployeeProfileAccountLink {
  return {
    organizationId: row.organizationId as OrganizationId,
    employeeProfileId: row.employeeProfileId,
    employeePrincipalId: row.employeePrincipalId as PrincipalId,
    linkedByPrincipalId: row.linkedByPrincipalId as PrincipalId,
    linkedAt: row.linkedAt instanceof Date ? row.linkedAt : new Date(String(row.linkedAt)),
  };
}
