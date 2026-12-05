import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  OnboardingTaskBlocker, OnboardingTaskBlockerRepository, ReportOnboardingTaskBlockerInput, RespondToOnboardingTaskBlockerInput,
} from '../application/employee-onboarding-task-blocker.ts';

function columns(context: ExecutionContext) {
  return sql`id AS "reportId", employee_principal_id AS "employeePrincipalId", action_number AS "actionNumber",
    reason, responsible_principal_id AS "responsiblePrincipalId",
    CASE WHEN responded_at <= ${context.now} THEN next_step END AS "nextStep",
    CASE WHEN responded_at <= ${context.now} THEN affects_start END AS "affectsStart"`;
}

export class PostgresEmployeeOnboardingTaskBlockerRepository implements OnboardingTaskBlockerRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async submit(context: ExecutionContext, report: ReportOnboardingTaskBlockerInput) {
    await this.transaction.execute(sql`
      INSERT INTO onboarding.employee_onboarding_task_blockers
        (organization_id, employee_principal_id, id, action_number, reason, responsible_principal_id, reported_at)
      SELECT plan.organization_id, plan.employee_principal_id, ${report.reportId}::uuid, ${report.actionNumber},
        ${report.reason}, plan.prepared_by, ${context.now}
      FROM onboarding.employee_onboarding_plans plan
      LEFT JOIN LATERAL (
        SELECT status FROM onboarding.employee_onboarding_progress progress
        WHERE progress.organization_id = plan.organization_id AND progress.employee_principal_id = plan.employee_principal_id
          AND progress.action_number = ${report.actionNumber} AND progress.recorded_at <= ${context.now}
        ORDER BY progress.recorded_at DESC LIMIT 1
      ) latest ON true
      WHERE plan.organization_id = ${context.organizationId}::uuid AND plan.employee_principal_id = ${context.principal.id}
        AND plan.prepared_at <= ${context.now} AND jsonb_array_length(plan.required_actions) >= ${report.actionNumber}
        AND latest.status IS DISTINCT FROM 'completed'
      ON CONFLICT (organization_id, employee_principal_id, id) DO NOTHING
    `);
  }

  async readOwn(context: ExecutionContext, reportId: string) {
    const result = await this.transaction.execute<OnboardingTaskBlocker>(sql`
      SELECT ${columns(context)} FROM onboarding.employee_onboarding_task_blockers
      WHERE organization_id = ${context.organizationId}::uuid AND employee_principal_id = ${context.principal.id}
        AND id = ${reportId}::uuid AND reported_at <= ${context.now}
    `);
    return result.rows[0];
  }

  async listAssigned(context: ExecutionContext) {
    const result = await this.transaction.execute<OnboardingTaskBlocker>(sql`
      SELECT ${columns(context)} FROM onboarding.employee_onboarding_task_blockers
      WHERE organization_id = ${context.organizationId}::uuid AND responsible_principal_id = ${context.principal.id}
        AND reported_at <= ${context.now}
      ORDER BY reported_at DESC, employee_principal_id, id
    `);
    return result.rows;
  }

  async respond(context: ExecutionContext, input: RespondToOnboardingTaskBlockerInput) {
    const result = await this.transaction.execute(sql`
      UPDATE onboarding.employee_onboarding_task_blockers
      SET next_step = ${input.nextStep}, affects_start = ${input.affectsStart}, responded_at = coalesce(responded_at, ${context.now})
      WHERE organization_id = ${context.organizationId}::uuid AND employee_principal_id = ${input.employeePrincipalId}
        AND id = ${input.reportId}::uuid AND responsible_principal_id = ${context.principal.id} AND reported_at <= ${context.now}
        AND (responded_at IS NULL OR (responded_at <= ${context.now} AND next_step = ${input.nextStep}
          AND affects_start = ${input.affectsStart}))
      RETURNING id
    `);
    return result.rows.length > 0;
  }
}
