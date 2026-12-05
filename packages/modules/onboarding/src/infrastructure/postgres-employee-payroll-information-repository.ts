import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { EmployeePayrollInformationRepository } from '../application/employee-payroll-information.ts';

export class PostgresEmployeePayrollInformationRepository implements EmployeePayrollInformationRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async request(context: ExecutionContext, employeePrincipalId: string) {
    const result = await this.transaction.execute(sql`
      INSERT INTO onboarding.employee_payroll_information (organization_id, employee_principal_id, requested_at)
      SELECT organization_id, employee_principal_id, ${context.now}
      FROM onboarding.employee_onboarding_plans
      WHERE organization_id = ${context.organizationId}::uuid AND employee_principal_id = ${employeePrincipalId}
        AND prepared_at <= ${context.now}
      ON CONFLICT (organization_id, employee_principal_id) DO NOTHING
      RETURNING employee_principal_id
    `);
    if (result.rows.length > 0) return true;
    const existing = await this.transaction.execute(sql`
      SELECT 1 FROM onboarding.employee_payroll_information
      WHERE organization_id = ${context.organizationId}::uuid AND employee_principal_id = ${employeePrincipalId}
        AND requested_at <= ${context.now}
    `);
    return existing.rows.length > 0;
  }

  async submit(context: ExecutionContext, reference: string) {
    const result = await this.transaction.execute<{ receivedAt: string | Date }>(sql`
      UPDATE onboarding.employee_payroll_information
      SET submission_reference = ${reference}::uuid, received_at = coalesce(received_at, ${context.now})
      WHERE organization_id = ${context.organizationId}::uuid AND employee_principal_id = ${context.principal.id}
        AND requested_at <= ${context.now}
        AND (received_at IS NULL OR (received_at <= ${context.now} AND submission_reference = ${reference}::uuid))
      RETURNING received_at AS "receivedAt"
    `);
    const row = result.rows[0];
    return row ? new Date(row.receivedAt) : undefined;
  }

  async read(context: ExecutionContext) {
    const result = await this.transaction.execute<{ receivedAt: string | Date | null }>(sql`
      SELECT CASE WHEN received_at <= ${context.now} THEN received_at END AS "receivedAt"
      FROM onboarding.employee_payroll_information
      WHERE organization_id = ${context.organizationId}::uuid AND employee_principal_id = ${context.principal.id}
        AND requested_at <= ${context.now}
    `);
    const row = result.rows[0];
    return row ? { receivedAt: row.receivedAt === null ? null : new Date(row.receivedAt) } : undefined;
  }

  async submitChange(context: ExecutionContext, reference: string) {
    const result = await this.transaction.execute<{ receivedAt: string | Date }>(sql`
      INSERT INTO onboarding.employee_payroll_information_changes
        (organization_id, employee_principal_id, submission_reference, received_at)
      SELECT organization_id, employee_principal_id, ${reference}::uuid, ${context.now}
      FROM onboarding.employee_payroll_information
      WHERE organization_id = ${context.organizationId}::uuid AND employee_principal_id = ${context.principal.id}
        AND received_at <= ${context.now} AND submission_reference <> ${reference}::uuid
      ON CONFLICT (organization_id, employee_principal_id, submission_reference) DO NOTHING
      RETURNING received_at AS "receivedAt"
    `);
    const row = result.rows[0];
    return row ? new Date(row.receivedAt) : this.readChange(context, reference);
  }

  async readChange(context: ExecutionContext, reference: string) {
    const result = await this.transaction.execute<{ receivedAt: string | Date }>(sql`
      SELECT received_at AS "receivedAt" FROM onboarding.employee_payroll_information_changes
      WHERE organization_id = ${context.organizationId}::uuid AND employee_principal_id = ${context.principal.id}
        AND submission_reference = ${reference}::uuid AND received_at <= ${context.now}
    `);
    const row = result.rows[0];
    return row ? new Date(row.receivedAt) : undefined;
  }
}
