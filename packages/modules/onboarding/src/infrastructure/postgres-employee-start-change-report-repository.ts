import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  AssignedEmployeeStartChangeReport, EmployeeStartChangeReport, EmployeeStartChangeReportRepository, ReportEmployeeStartChangeInput,
} from '../application/employee-start-change-report.ts';

const reportColumns = sql`id AS "reportId", previous_start::text AS "previousStart", reported_start::text AS "reportedStart",
  received_at AS "receivedAt", responsible_principal_id AS "responsiblePrincipalId"`;
type ReportRow = Omit<EmployeeStartChangeReport, 'status' | 'receivedAt'> & { receivedAt: string | Date };

export class PostgresEmployeeStartChangeReportRepository implements EmployeeStartChangeReportRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async submit(context: ExecutionContext, input: ReportEmployeeStartChangeInput) {
    await this.transaction.execute(sql`
      INSERT INTO onboarding.employee_onboarding_start_change_reports
        (organization_id, employee_principal_id, id, previous_start, reported_start, received_at, responsible_principal_id)
      SELECT plan.organization_id, plan.employee_principal_id, ${input.reportId}::uuid,
        ${input.previousStart}::date, ${input.reportedStart}::date, ${context.now}, plan.prepared_by
      FROM onboarding.employee_onboarding_plans plan
      LEFT JOIN LATERAL (
        SELECT revised_start FROM onboarding.employee_onboarding_start_changes change
        WHERE change.organization_id = plan.organization_id AND change.employee_principal_id = plan.employee_principal_id
          AND change.recorded_at <= ${context.now}
        ORDER BY change.recorded_at DESC LIMIT 1
      ) latest ON true
      WHERE plan.organization_id = ${context.organizationId}::uuid AND plan.employee_principal_id = ${context.principal.id}
        AND plan.prepared_at <= ${context.now} AND coalesce(latest.revised_start, plan.starts_on) = ${input.previousStart}::date
      ON CONFLICT (organization_id, employee_principal_id, id) DO NOTHING
    `);
  }

  async readOwn(context: ExecutionContext, reportId: string): Promise<EmployeeStartChangeReport | undefined> {
    const result = await this.transaction.execute<ReportRow>(sql`
      SELECT ${reportColumns} FROM onboarding.employee_onboarding_start_change_reports
      WHERE organization_id = ${context.organizationId}::uuid AND employee_principal_id = ${context.principal.id}
        AND id = ${reportId}::uuid AND received_at <= ${context.now}
    `);
    const row = result.rows[0];
    return row && { ...row, status: 'received', receivedAt: new Date(row.receivedAt) };
  }

  async listAssigned(context: ExecutionContext): Promise<readonly AssignedEmployeeStartChangeReport[]> {
    const result = await this.transaction.execute<ReportRow & { employeePrincipalId: string }>(sql`
      SELECT ${reportColumns}, employee_principal_id AS "employeePrincipalId"
      FROM onboarding.employee_onboarding_start_change_reports
      WHERE organization_id = ${context.organizationId}::uuid AND responsible_principal_id = ${context.principal.id}
        AND received_at <= ${context.now}
      ORDER BY received_at DESC, employee_principal_id, id
    `);
    return result.rows.map(row => ({ ...row, status: 'received', receivedAt: new Date(row.receivedAt) }));
  }
}
