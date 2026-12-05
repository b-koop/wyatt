import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { EmployeePayStatement, EmployeePayStatementRepository, PublishEmployeePayStatementInput } from '../application/employee-pay-statement.ts';

export class PostgresEmployeePayStatementRepository implements EmployeePayStatementRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async publish(context: ExecutionContext, input: PublishEmployeePayStatementInput) {
    const values = { earnings: JSON.stringify(input.earnings), deductions: JSON.stringify(input.deductions), details: input.employerDetails ?? null };
    const result = await this.transaction.execute(sql`
      INSERT INTO finance.employee_pay_statements
        (organization_id, payroll_id, employee_principal_id, period_start, period_end, currency, earnings, deductions,
         net_pay_minor, employer_details, published_by, published_at)
      SELECT organization_id, payroll_id, ${input.employeePrincipalId}, ${input.periodStart}::date, ${input.periodEnd}::date,
        ${input.currency}, ${values.earnings}::jsonb, ${values.deductions}::jsonb, ${input.netPayMinor}::bigint,
        ${values.details}, ${context.principal.id}, ${context.now}
      FROM finance.payroll_payment_observations
      WHERE organization_id = ${context.organizationId}::uuid AND payroll_id = ${input.payrollId}::uuid
        AND outcome = 'completed' AND observed_at <= ${context.now}
      ON CONFLICT (organization_id, payroll_id, employee_principal_id) DO NOTHING
      RETURNING payroll_id
    `);
    if (result.rows.length > 0) return true;
    const existing = await this.transaction.execute(sql`
      SELECT 1 FROM finance.employee_pay_statements
      WHERE organization_id = ${context.organizationId}::uuid AND payroll_id = ${input.payrollId}::uuid
        AND employee_principal_id = ${input.employeePrincipalId} AND published_at <= ${context.now}
        AND period_start = ${input.periodStart}::date AND period_end = ${input.periodEnd}::date AND currency = ${input.currency}
        AND earnings = ${values.earnings}::jsonb AND deductions = ${values.deductions}::jsonb
        AND net_pay_minor = ${input.netPayMinor}::bigint AND employer_details IS NOT DISTINCT FROM ${values.details}::text
    `);
    return existing.rows.length > 0;
  }

  async readOwn(context: ExecutionContext, payrollId: string): Promise<EmployeePayStatement | undefined> {
    const result = await this.transaction.execute<Omit<EmployeePayStatement, 'netPayMinor' | 'employerDetails'> & {
      netPayMinor: string; employerDetails: string | null;
    }>(sql`
      SELECT payroll_id AS "payrollId", period_start::text AS "periodStart", period_end::text AS "periodEnd",
        currency, earnings, deductions, net_pay_minor::text AS "netPayMinor", employer_details AS "employerDetails"
      FROM finance.employee_pay_statements
      WHERE organization_id = ${context.organizationId}::uuid AND payroll_id = ${payrollId}::uuid
        AND employee_principal_id = ${context.principal.id} AND published_at <= ${context.now}
    `);
    const row = result.rows[0];
    if (!row) return undefined;
    const { employerDetails, netPayMinor, ...statement } = row;
    return { ...statement, netPayMinor: Number(netPayMinor), ...(employerDetails === null ? {} : { employerDetails }) };
  }
}
