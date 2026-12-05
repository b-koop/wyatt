import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  EmployeeOnboardingInstructions, EmployeeOnboardingPlanRepository, PrepareEmployeeOnboardingInput,
} from '../application/employee-onboarding-plan.ts';

export class PostgresEmployeeOnboardingPlanRepository implements EmployeeOnboardingPlanRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async prepare(context: ExecutionContext, plan: PrepareEmployeeOnboardingInput) {
    const result = await this.transaction.execute(sql`
      INSERT INTO onboarding.employee_onboarding_plans
        (organization_id, employee_principal_id, employment_approval_reference, starts_on, required_actions, prepared_at, prepared_by)
      VALUES (${context.organizationId}::uuid, ${plan.employeePrincipalId}, ${plan.employmentApprovalReference},
        ${plan.startsOn}::date, ${JSON.stringify(plan.requiredActions)}::jsonb, ${context.now}, ${context.principal.id})
      ON CONFLICT (organization_id, employee_principal_id) DO NOTHING
      RETURNING employee_principal_id
    `);
    return result.rows.length > 0;
  }

  async findOwnInstructions(context: ExecutionContext) {
    const result = await this.transaction.execute<EmployeeOnboardingInstructions>(sql`
      SELECT to_char(starts_on, 'YYYY-MM-DD') AS "startsOn", required_actions -> 0 AS "nextRequiredAction"
      FROM onboarding.employee_onboarding_plans
      WHERE organization_id = ${context.organizationId}::uuid AND employee_principal_id = ${context.principal.id}
        AND prepared_at <= ${context.now}
    `);
    return result.rows[0];
  }
}
