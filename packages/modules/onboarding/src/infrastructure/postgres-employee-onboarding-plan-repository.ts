import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  ApproveEmployeeOnboardingStartChangeInput, EmployeeOnboardingStartChange, EmployeeOnboardingInstructions, EmployeeOnboardingPlanRepository, PrepareEmployeeOnboardingInput, EmployeeOnboardingFulfillment, EmployeeOnboardingProgress, EmployeeOnboardingStatusReport, EmployeeOnboardingReminder, SendEmployeeOnboardingReminderInput, RecordEmployeeOnboardingProgressInput, SubmitEmployeeOnboardingFulfillmentInput,
} from '../application/employee-onboarding-plan.ts';

const latestStartChange = sql`
  SELECT id, revised_start, recorded_at
  FROM onboarding.employee_onboarding_start_changes change
  WHERE change.organization_id = plan.organization_id AND change.employee_principal_id = plan.employee_principal_id
    AND change.recorded_at IS NOT NULL
  ORDER BY change.recorded_at DESC
  LIMIT 1
`;

function latestActionStatus(now: Date) {
  return sql`
    SELECT status FROM onboarding.employee_onboarding_progress progress
    WHERE progress.organization_id = plan.organization_id AND progress.employee_principal_id = plan.employee_principal_id
      AND progress.action_number = actions.position AND progress.recorded_at <= ${now}
    ORDER BY progress.recorded_at DESC LIMIT 1
  `;
}

const reminderFields = sql`id AS "reminderId", employee_principal_id AS "employeePrincipalId",
  outstanding_actions AS "outstandingActions", 'available_in_app' AS status`;

export class PostgresEmployeeOnboardingPlanRepository implements EmployeeOnboardingPlanRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async submitFulfillment(context: ExecutionContext, input: SubmitEmployeeOnboardingFulfillmentInput) {
    const result = await this.transaction.execute<{ id: string }>(sql`
      INSERT INTO onboarding.employee_onboarding_fulfillment
        (organization_id, employee_principal_id, kind, item, approval_reference, fulfillment_contact, submitted_at, submitted_by)
      SELECT plan.organization_id, plan.employee_principal_id, ${input.kind}, ${input.item}, ${input.approvalReference},
        ${input.fulfillmentContact}, ${context.now}, ${context.principal.id}
      FROM onboarding.employee_onboarding_plans plan
      WHERE plan.organization_id = ${context.organizationId}::uuid AND plan.employee_principal_id = ${input.employeePrincipalId}
        AND plan.prepared_at <= ${context.now}
      ON CONFLICT (organization_id, employee_principal_id, kind, item, approval_reference) DO NOTHING
      RETURNING id
    `);
    return result.rows[0]?.id;
  }

  async findFulfillment(context: ExecutionContext, id: string) {
    const result = await this.transaction.execute<EmployeeOnboardingFulfillment>(sql`
      SELECT kind, item, fulfillment_contact AS "fulfillmentContact", 'awaiting_fulfillment' AS status
      FROM onboarding.employee_onboarding_fulfillment
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${id}::uuid AND submitted_at <= ${context.now}
    `);
    return result.rows[0];
  }

  async sendReminder(context: ExecutionContext, input: SendEmployeeOnboardingReminderInput) {
    const sent = await this.transaction.execute<EmployeeOnboardingReminder>(sql`
      WITH snapshot AS (
        SELECT plan.organization_id, plan.employee_principal_id, array_agg(actions.action ->> 'name' ORDER BY actions.position) AS names
        FROM onboarding.employee_onboarding_plans plan
        CROSS JOIN LATERAL jsonb_array_elements(plan.required_actions) WITH ORDINALITY AS actions(action, position)
        LEFT JOIN LATERAL (${latestActionStatus(context.now)}) progress ON true
        WHERE plan.organization_id = ${context.organizationId}::uuid AND plan.employee_principal_id = ${input.employeePrincipalId}
          AND plan.prepared_at <= ${context.now} AND coalesce(progress.status, 'outstanding') = 'outstanding'
        GROUP BY plan.organization_id, plan.employee_principal_id
      )
      INSERT INTO onboarding.employee_onboarding_reminders
        (organization_id, id, employee_principal_id, outstanding_actions, sent_at, sent_by)
      SELECT organization_id, ${input.reminderId}::uuid, employee_principal_id, names, ${context.now}, ${context.principal.id}
      FROM snapshot
      ON CONFLICT (organization_id, id) DO NOTHING
      RETURNING ${reminderFields}
    `);
    if (sent.rows[0]) return sent.rows[0];
    const existing = await this.transaction.execute<EmployeeOnboardingReminder>(sql`
      SELECT ${reminderFields}
      FROM onboarding.employee_onboarding_reminders
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.reminderId}::uuid
        AND employee_principal_id = ${input.employeePrincipalId} AND sent_by = ${context.principal.id}
        AND sent_at <= ${context.now}
    `);
    return existing.rows[0];
  }

  async listOwnReminders(context: ExecutionContext) {
    const result = await this.transaction.execute<EmployeeOnboardingReminder>(sql`
      SELECT ${reminderFields}
      FROM onboarding.employee_onboarding_reminders
      WHERE organization_id = ${context.organizationId}::uuid AND employee_principal_id = ${context.principal.id}
        AND sent_at <= ${context.now}
      ORDER BY sent_at DESC, id
    `);
    return result.rows;
  }

  async recordProgress(context: ExecutionContext, input: RecordEmployeeOnboardingProgressInput, ownCompletion = false) {
    const lockKey = JSON.stringify([context.organizationId, input.employeePrincipalId, input.actionNumber, 'employee_onboarding_progress']);
    await this.transaction.execute(sql`SELECT pg_advisory_xact_lock(hashtextextended(${lockKey}, 0))`);
    const result = await this.transaction.execute(sql`
      INSERT INTO onboarding.employee_onboarding_progress
        (organization_id, employee_principal_id, action_number, status, recorded_at, recorded_by)
      SELECT plan.organization_id, plan.employee_principal_id, ${input.actionNumber}, ${input.status}, ${context.now}, ${context.principal.id}
      FROM onboarding.employee_onboarding_plans plan
      WHERE plan.organization_id = ${context.organizationId}::uuid AND plan.employee_principal_id = ${input.employeePrincipalId}
        AND plan.prepared_at <= ${context.now} AND ${input.actionNumber} <= jsonb_array_length(plan.required_actions)
        AND (NOT ${ownCompletion} OR (
          plan.employee_principal_id = ${context.principal.id}
          AND plan.required_actions -> (${input.actionNumber}::int - 1) -> 'employeeCompletable' = 'true'::jsonb
          AND coalesce((SELECT progress.status FROM onboarding.employee_onboarding_progress progress
            WHERE progress.organization_id = plan.organization_id AND progress.employee_principal_id = plan.employee_principal_id
              AND progress.action_number = ${input.actionNumber} AND progress.recorded_at <= ${context.now}
            ORDER BY progress.recorded_at DESC LIMIT 1), 'outstanding') = 'outstanding'
        ))
      ON CONFLICT (organization_id, employee_principal_id, action_number, recorded_at) DO NOTHING
      RETURNING action_number
    `);
    return result.rows.length > 0;
  }

  async summarizeProgress(context: ExecutionContext) {
    const result = await this.transaction.execute<EmployeeOnboardingStatusReport>(sql`
      SELECT count(DISTINCT plan.employee_principal_id)::int AS employees,
        count(*) FILTER (WHERE progress.status = 'completed')::int AS completed,
        count(*) FILTER (WHERE coalesce(progress.status, 'outstanding') = 'outstanding')::int AS outstanding,
        count(*) FILTER (WHERE progress.status = 'blocked')::int AS blocked
      FROM onboarding.employee_onboarding_plans plan
      CROSS JOIN LATERAL jsonb_array_elements(plan.required_actions) WITH ORDINALITY AS actions(action, position)
      LEFT JOIN LATERAL (${latestActionStatus(context.now)}) progress ON true
      WHERE plan.organization_id = ${context.organizationId}::uuid AND plan.prepared_at <= ${context.now}
    `);
    return result.rows[0]!;
  }

  async findProgress(context: ExecutionContext, employeePrincipalId: string) {
    const result = await this.transaction.execute<EmployeeOnboardingProgress>(sql`
      SELECT plan.employee_principal_id AS "employeePrincipalId", jsonb_agg(jsonb_build_object(
        'actionNumber', actions.position, 'name', actions.action ->> 'name',
        'status', coalesce(progress.status, 'outstanding')
      ) ORDER BY actions.position) AS actions
      FROM onboarding.employee_onboarding_plans plan
      CROSS JOIN LATERAL jsonb_array_elements(plan.required_actions) WITH ORDINALITY AS actions(action, position)
      LEFT JOIN LATERAL (
        ${latestActionStatus(context.now)}
      ) progress ON true
      WHERE plan.organization_id = ${context.organizationId}::uuid AND plan.employee_principal_id = ${employeePrincipalId}
        AND plan.prepared_at <= ${context.now}
      GROUP BY plan.employee_principal_id
    `);
    return result.rows[0];
  }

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

  async approveStartChange(context: ExecutionContext, input: ApproveEmployeeOnboardingStartChangeInput) {
    const result = await this.transaction.execute<{ id: string }>(sql`
      INSERT INTO onboarding.employee_onboarding_start_changes
        (organization_id, employee_principal_id, previous_start, previous_change_id, revised_start, approval_reference, approved_at, approved_by)
      SELECT plan.organization_id, plan.employee_principal_id, ${input.previousStart}::date, latest.id,
        ${input.revisedStart}::date, ${input.approvalReference}, ${context.now}, ${context.principal.id}
      FROM onboarding.employee_onboarding_plans plan
      LEFT JOIN LATERAL (${latestStartChange}) latest ON true
      WHERE plan.organization_id = ${context.organizationId}::uuid AND plan.employee_principal_id = ${input.employeePrincipalId}
        AND plan.prepared_at <= ${context.now} AND (latest.id IS NULL OR latest.recorded_at <= ${context.now})
        AND coalesce(latest.revised_start, plan.starts_on) = ${input.previousStart}::date
      ON CONFLICT (organization_id, employee_principal_id, approval_reference) DO NOTHING
      RETURNING id
    `);
    return result.rows[0]?.id;
  }

  async recordStartChange(context: ExecutionContext, changeId: string) {
    const target = await this.transaction.execute<{ employeePrincipalId: string }>(sql`
      SELECT employee_principal_id AS "employeePrincipalId"
      FROM onboarding.employee_onboarding_start_changes
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${changeId}::uuid AND approved_at <= ${context.now}
    `);
    const employee = target.rows[0];
    if (!employee) return undefined;
    const lockKey = JSON.stringify([context.organizationId, employee.employeePrincipalId, 'employee_onboarding_start']);
    await this.transaction.execute(sql`SELECT pg_advisory_xact_lock(hashtextextended(${lockKey}, 0))`);
    const result = await this.transaction.execute<EmployeeOnboardingStartChange>(sql`
      WITH recorded AS (
        UPDATE onboarding.employee_onboarding_start_changes approved
        SET recorded_at = ${context.now}, recorded_by = ${context.principal.id}
        FROM onboarding.employee_onboarding_plans plan
        LEFT JOIN LATERAL (${latestStartChange}) latest ON true
        WHERE approved.organization_id = ${context.organizationId}::uuid AND approved.id = ${changeId}::uuid
          AND plan.organization_id = approved.organization_id AND plan.employee_principal_id = approved.employee_principal_id
          AND approved.recorded_at IS NULL AND approved.previous_change_id IS NOT DISTINCT FROM latest.id
          AND (latest.id IS NULL OR latest.recorded_at < ${context.now})
        RETURNING approved.id
      )
      SELECT to_char(approved.previous_start, 'YYYY-MM-DD') AS "previousStart",
        to_char(approved.revised_start, 'YYYY-MM-DD') AS "revisedStart",
        ARRAY(SELECT action ->> 'name' FROM jsonb_array_elements(plan.required_actions) WITH ORDINALITY AS actions(action, position)
          WHERE action -> 'dependsOnStartDate' IS DISTINCT FROM 'false'::jsonb ORDER BY position) AS "actionsNeedingReview"
      FROM onboarding.employee_onboarding_start_changes approved
      JOIN onboarding.employee_onboarding_plans plan USING (organization_id, employee_principal_id)
      WHERE approved.organization_id = ${context.organizationId}::uuid AND approved.id = ${changeId}::uuid
        AND (approved.recorded_at <= ${context.now} OR EXISTS (SELECT 1 FROM recorded))
    `);
    return result.rows[0];
  }

  async findOwnInstructions(context: ExecutionContext) {
    const result = await this.transaction.execute<EmployeeOnboardingInstructions>(sql`
      SELECT to_char(coalesce(latest.revised_start, plan.starts_on), 'YYYY-MM-DD') AS "startsOn",
        next_action.action - 'dependsOnStartDate' - 'employeeCompletable' AS "nextRequiredAction"
      FROM onboarding.employee_onboarding_plans plan
      LEFT JOIN LATERAL (
        SELECT revised_start FROM onboarding.employee_onboarding_start_changes change
        WHERE change.organization_id = plan.organization_id AND change.employee_principal_id = plan.employee_principal_id
          AND change.recorded_at <= ${context.now}
        ORDER BY change.recorded_at DESC LIMIT 1
      ) latest ON true
      LEFT JOIN LATERAL (
        SELECT actions.action
        FROM jsonb_array_elements(plan.required_actions) WITH ORDINALITY AS actions(action, position)
        LEFT JOIN LATERAL (${latestActionStatus(context.now)}) progress ON true
        WHERE progress.status IS DISTINCT FROM 'completed'
        ORDER BY actions.position LIMIT 1
      ) next_action ON true
      WHERE plan.organization_id = ${context.organizationId}::uuid AND plan.employee_principal_id = ${context.principal.id}
        AND plan.prepared_at <= ${context.now}
    `);
    return result.rows[0];
  }
}
