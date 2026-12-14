import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';

export async function isCurrentReportingManager(context: ExecutionContext, workerPrincipalId: string, transaction: DatabaseTransaction) {
  const snapshotDate = context.now.toISOString().slice(0, 10);
  const result = await transaction.execute<{ matches: boolean }>(sql`
    SELECT EXISTS (
      SELECT 1
      FROM workforce.employee_profile_account_links link
      JOIN workforce.employee_profiles profile
        ON profile.organization_id = link.organization_id AND profile.id = link.employee_profile_id
      LEFT JOIN LATERAL (
        SELECT manager_id
        FROM workforce.future_employee_assignments
        WHERE organization_id = profile.organization_id AND profile_id = profile.id
          AND effective_date <= ${snapshotDate}::date AND recorded_at <= ${context.now}
        ORDER BY effective_date DESC, recorded_at DESC, id DESC LIMIT 1
      ) assignment ON true
      WHERE link.organization_id = ${context.organizationId}::uuid AND link.employee_principal_id = ${workerPrincipalId}
        AND link.linked_at <= ${context.now} AND coalesce(assignment.manager_id, profile.manager_id) = ${context.principal.id}
    ) AS matches
  `);
  return result.rows[0]?.matches ?? false;
}
