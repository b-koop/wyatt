import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  ConfirmProjectMemberCapacityInput, ProjectPlanTaskAssignment, ProjectTask, ProjectTeamRepository,
} from '../application/project-team.ts';
import type { RecordProjectTaskInput } from '../application/project-team.ts';

type TaskRow = Omit<ProjectTask, 'startDate' | 'endDate'> & { startDate: string | Date; endDate: string | Date };

function calendarDate(value: string | Date) {
  return value instanceof Date ? value.toISOString().slice(0, 10) : value.slice(0, 10);
}

export class PostgresProjectTeamRepository implements ProjectTeamRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async recordTask(context: ExecutionContext, input: RecordProjectTaskInput): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      INSERT INTO projects.project_tasks (
        organization_id, id, plan_id, title, owner_role, estimated_effort_hours, start_date, end_date, milestone_index
      ) VALUES (
        ${context.organizationId}, ${input.taskId}, ${input.planId}, ${input.title}, ${input.ownerRole},
        ${input.estimatedEffortHours}, ${input.startDate}::date, ${input.endDate}::date, ${input.milestoneIndex ?? null}
      ) ON CONFLICT (organization_id, id) DO NOTHING RETURNING id
    `);
    if (result.rows.length) return true;
    const existing = await this.transaction.execute(sql`
      SELECT 1 FROM projects.project_tasks
      WHERE organization_id = ${context.organizationId} AND id = ${input.taskId} AND plan_id = ${input.planId}
        AND title = ${input.title} AND owner_role = ${input.ownerRole}
        AND estimated_effort_hours = ${input.estimatedEffortHours}
        AND start_date = ${input.startDate}::date AND end_date = ${input.endDate}::date
        AND milestone_index IS NOT DISTINCT FROM ${input.milestoneIndex ?? null}
    `);
    return existing.rows.length > 0;
  }

  async confirmCapacity(context: ExecutionContext, input: ConfirmProjectMemberCapacityInput): Promise<boolean> {
    const lockKey = [context.organizationId, input.planId, input.memberPrincipalId, input.ownerRole].join(':');
    await this.transaction.execute(sql`SELECT pg_advisory_xact_lock(hashtextextended(${lockKey}, 0))`);
    const overlapping = await this.transaction.execute(sql`
      SELECT 1 FROM projects.project_member_capacity
      WHERE organization_id = ${context.organizationId} AND plan_id = ${input.planId}
        AND member_principal_id = ${input.memberPrincipalId} AND owner_role = ${input.ownerRole}
        AND start_date <= ${input.endDate}::date AND end_date >= ${input.startDate}::date
        AND NOT (start_date = ${input.startDate}::date AND end_date = ${input.endDate}::date
          AND capacity_hours = ${input.capacityHours})
    `);
    if (overlapping.rows.length) return false;
    const result = await this.transaction.execute(sql`
      INSERT INTO projects.project_member_capacity (
        organization_id, plan_id, member_principal_id, owner_role, start_date, end_date, capacity_hours
      ) VALUES (
        ${context.organizationId}, ${input.planId}, ${input.memberPrincipalId}, ${input.ownerRole},
        ${input.startDate}::date, ${input.endDate}::date, ${input.capacityHours}
      ) ON CONFLICT (organization_id, plan_id, member_principal_id, owner_role, start_date, end_date) DO NOTHING
      RETURNING capacity_hours
    `);
    if (result.rows.length) return true;
    const existing = await this.transaction.execute(sql`
      SELECT 1 FROM projects.project_member_capacity
      WHERE organization_id = ${context.organizationId} AND plan_id = ${input.planId}
        AND member_principal_id = ${input.memberPrincipalId} AND owner_role = ${input.ownerRole}
        AND start_date = ${input.startDate}::date AND end_date = ${input.endDate}::date
        AND capacity_hours = ${input.capacityHours}
    `);
    return existing.rows.length > 0;
  }

  async assignTask(
    context: ExecutionContext, { taskId, memberPrincipalId, planId }: { taskId: string; memberPrincipalId: string; planId: string },
  ): Promise<'assigned' | 'not_found' | 'conflict'> {
    const taskResult = await this.transaction.execute<TaskRow>(sql`
      SELECT id AS "taskId", plan_id AS "planId", title, owner_role AS "ownerRole",
        estimated_effort_hours AS "estimatedEffortHours", start_date AS "startDate", end_date AS "endDate",
        milestone_index AS "milestoneIndex", assigned_member_principal_id AS "assignedMemberPrincipalId"
      FROM projects.project_tasks
      WHERE organization_id = ${context.organizationId} AND id = ${taskId} AND plan_id = ${planId}
      FOR UPDATE
    `);
    const task = taskResult.rows[0];
    if (!task) return 'not_found';

    const lockKey = [context.organizationId, planId, memberPrincipalId, task.ownerRole].join(':');
    await this.transaction.execute(sql`SELECT pg_advisory_xact_lock(hashtextextended(${lockKey}, 0))`);

    const capacityResult = await this.transaction.execute<{ capacityHours: number }>(sql`
      SELECT capacity_hours AS "capacityHours" FROM projects.project_member_capacity
      WHERE organization_id = ${context.organizationId} AND plan_id = ${planId}
        AND member_principal_id = ${memberPrincipalId} AND owner_role = ${task.ownerRole}
        AND start_date <= ${calendarDate(task.startDate)}::date AND end_date >= ${calendarDate(task.endDate)}::date
      LIMIT 1
    `);
    const capacity = capacityResult.rows[0];
    if (!capacity || task.estimatedEffortHours > capacity.capacityHours) return 'conflict';

    const assignedResult = await this.transaction.execute<{ assignedHours: number }>(sql`
      SELECT coalesce(sum(estimated_effort_hours), 0)::integer AS "assignedHours"
      FROM projects.project_tasks
      WHERE organization_id = ${context.organizationId} AND plan_id = ${planId}
        AND assigned_member_principal_id = ${memberPrincipalId} AND owner_role = ${task.ownerRole}
        AND start_date >= (
          SELECT start_date FROM projects.project_member_capacity
          WHERE organization_id = ${context.organizationId} AND plan_id = ${planId}
            AND member_principal_id = ${memberPrincipalId} AND owner_role = ${task.ownerRole}
            AND start_date <= ${calendarDate(task.startDate)}::date AND end_date >= ${calendarDate(task.endDate)}::date
          LIMIT 1
        )
        AND end_date <= (
          SELECT end_date FROM projects.project_member_capacity
          WHERE organization_id = ${context.organizationId} AND plan_id = ${planId}
            AND member_principal_id = ${memberPrincipalId} AND owner_role = ${task.ownerRole}
            AND start_date <= ${calendarDate(task.startDate)}::date AND end_date >= ${calendarDate(task.endDate)}::date
          LIMIT 1
        )
    `);
    const alreadyAssigned = assignedResult.rows[0]?.assignedHours ?? 0;
    if (task.assignedMemberPrincipalId === memberPrincipalId) return 'assigned';
    if (task.assignedMemberPrincipalId !== null || alreadyAssigned + task.estimatedEffortHours > capacity.capacityHours) return 'conflict';

    const updated = await this.transaction.execute(sql`
      UPDATE projects.project_tasks
      SET assigned_member_principal_id = ${memberPrincipalId}, assigned_at = ${context.now}
      WHERE organization_id = ${context.organizationId} AND id = ${taskId} AND assigned_member_principal_id IS NULL
      RETURNING id
    `);
    return updated.rows.length ? 'assigned' : 'conflict';
  }

  async readTask(context: ExecutionContext, taskId: string): Promise<ProjectTask | undefined> {
    const result = await this.transaction.execute<TaskRow>(sql`
      SELECT id AS "taskId", plan_id AS "planId", title, owner_role AS "ownerRole",
        estimated_effort_hours AS "estimatedEffortHours", start_date AS "startDate", end_date AS "endDate",
        milestone_index AS "milestoneIndex", assigned_member_principal_id AS "assignedMemberPrincipalId"
      FROM projects.project_tasks
      WHERE organization_id = ${context.organizationId} AND id = ${taskId}
    `);
    const task = result.rows[0];
    return task && { ...task, startDate: calendarDate(task.startDate), endDate: calendarDate(task.endDate) };
  }

  async listAssignments(context: ExecutionContext, planId: string): Promise<ProjectPlanTaskAssignment[]> {
    const result = await this.transaction.execute<Omit<ProjectPlanTaskAssignment, 'startDate' | 'endDate'> & {
      startDate: string | Date; endDate: string | Date;
    }>(sql`
      SELECT task.id AS "taskId", task.title, task.owner_role AS "ownerRole", task.start_date AS "startDate",
        task.end_date AS "endDate", task.assigned_member_principal_id AS "memberPrincipalId",
        task.estimated_effort_hours AS "estimatedEffortHours", capacity.capacity_hours AS "confirmedCapacityHours"
      FROM projects.project_tasks task
      JOIN projects.project_member_capacity capacity
        ON capacity.organization_id = task.organization_id AND capacity.plan_id = task.plan_id
          AND capacity.member_principal_id = task.assigned_member_principal_id AND capacity.owner_role = task.owner_role
          AND capacity.start_date <= task.start_date AND capacity.end_date >= task.end_date
      WHERE task.organization_id = ${context.organizationId} AND task.plan_id = ${planId}
        AND task.assigned_member_principal_id IS NOT NULL
      ORDER BY task.start_date, task.id
    `);
    return result.rows.map((row) => ({ ...row, startDate: calendarDate(row.startDate), endDate: calendarDate(row.endDate) }));
  }
  async reportTaskDelay(context: ExecutionContext, taskId: string, forecastCompletionDate: string): Promise<boolean> {
    const task = await this.transaction.execute(sql`
      SELECT id
      FROM projects.project_tasks
      WHERE organization_id = ${context.organizationId} AND id = ${taskId}
        AND assigned_member_principal_id = ${context.principal.id}
        AND assigned_at <= ${context.now}
      FOR UPDATE
    `);
    if (!task.rows.length) return false;

    const current = await this.transaction.execute<{
      forecastCompletionDate: string | Date;
      reportedAt: string | Date;
      recordedAt: string | Date | null;
    }>(sql`
      SELECT forecast_completion_date AS "forecastCompletionDate",
        reported_at AS "reportedAt", recorded_at AS "recordedAt"
      FROM projects.project_task_forecasts
      WHERE organization_id = ${context.organizationId} AND task_id = ${taskId}
    `);
    const forecast = current.rows[0];
    if (forecast) {
      const reportedAt = forecast.reportedAt instanceof Date ? forecast.reportedAt : new Date(forecast.reportedAt);
      const recordedAt = forecast.recordedAt === null
        ? null
        : forecast.recordedAt instanceof Date ? forecast.recordedAt : new Date(forecast.recordedAt);
      const incomingAt = new Date(context.now);
      if (reportedAt > incomingAt || (recordedAt !== null && recordedAt > incomingAt)) return false;
      if (calendarDate(forecast.forecastCompletionDate) !== forecastCompletionDate) {
        await this.transaction.execute(sql`
          INSERT INTO projects.project_task_forecast_history (
            organization_id, task_id, revision, forecast_completion_date, reported_by, reported_at, recorded_by, recorded_at
          )
          SELECT ${context.organizationId}, ${taskId}, COALESCE(MAX(revision), 0) + 1,
            ${calendarDate(forecast.forecastCompletionDate)}::date, current.reported_by, current.reported_at,
            current.recorded_by, current.recorded_at
          FROM projects.project_task_forecasts current
          LEFT JOIN projects.project_task_forecast_history history
            ON history.organization_id = current.organization_id AND history.task_id = current.task_id
          WHERE current.organization_id = ${context.organizationId} AND current.task_id = ${taskId}
          GROUP BY current.reported_by, current.reported_at, current.recorded_by, current.recorded_at
        `);
      }
    }

    const result = await this.transaction.execute(sql`
      INSERT INTO projects.project_task_forecasts (organization_id, task_id, forecast_completion_date, reported_by, reported_at)
      SELECT ${context.organizationId}, id, ${forecastCompletionDate}::date, assigned_member_principal_id, ${context.now}
      FROM projects.project_tasks
      WHERE organization_id = ${context.organizationId} AND id = ${taskId}
        AND assigned_member_principal_id = ${context.principal.id}
        AND assigned_at <= ${context.now}
      ON CONFLICT (organization_id, task_id) DO UPDATE
        SET recorded_by = CASE
              WHEN projects.project_task_forecasts.forecast_completion_date IS DISTINCT FROM EXCLUDED.forecast_completion_date
                THEN NULL
              ELSE projects.project_task_forecasts.recorded_by
            END,
            recorded_at = CASE
              WHEN projects.project_task_forecasts.forecast_completion_date IS DISTINCT FROM EXCLUDED.forecast_completion_date
                THEN NULL
              ELSE projects.project_task_forecasts.recorded_at
            END,
            forecast_completion_date = EXCLUDED.forecast_completion_date,
            reported_by = EXCLUDED.reported_by,
            reported_at = CASE
              WHEN projects.project_task_forecasts.forecast_completion_date IS DISTINCT FROM EXCLUDED.forecast_completion_date
                THEN EXCLUDED.reported_at
              ELSE projects.project_task_forecasts.reported_at
            END
      WHERE projects.project_task_forecasts.reported_at <= EXCLUDED.reported_at
        AND (
          projects.project_task_forecasts.recorded_at IS NULL
          OR projects.project_task_forecasts.recorded_at <= EXCLUDED.reported_at
        )
      RETURNING task_id
    `);
    return result.rows.length > 0;
  }

  async recordTaskForecast(context: ExecutionContext, taskId: string, forecastCompletionDate: string): Promise<boolean> {
    const task = await this.transaction.execute(sql`
      SELECT id FROM projects.project_tasks
      WHERE organization_id = ${context.organizationId} AND id = ${taskId}
      FOR UPDATE
    `);
    if (!task.rows.length) return false;
    const result = await this.transaction.execute(sql`
      UPDATE projects.project_task_forecasts
      SET recorded_by = COALESCE(recorded_by, ${context.principal.id}),
          recorded_at = COALESCE(recorded_at, ${context.now})
      WHERE organization_id = ${context.organizationId} AND task_id = ${taskId}
        AND forecast_completion_date = ${forecastCompletionDate}
        AND reported_at <= ${context.now}
        AND (recorded_at IS NULL OR recorded_at <= ${context.now})
      RETURNING task_id
    `);
    return result.rows.length > 0;
  }

  async readTaskForecast(context: ExecutionContext, taskId: string) {
    const result = await this.transaction.execute<{ forecastCompletionDate: string | Date; recorded: boolean }>(sql`
      WITH revisions AS (
        SELECT forecast_completion_date, reported_at, recorded_at, revision
        FROM projects.project_task_forecast_history
        WHERE organization_id = ${context.organizationId} AND task_id = ${taskId}
          AND reported_at <= ${context.now}
        UNION ALL
        SELECT forecast.forecast_completion_date, forecast.reported_at, forecast.recorded_at,
          COALESCE((
            SELECT MAX(history.revision)
            FROM projects.project_task_forecast_history history
            WHERE history.organization_id = forecast.organization_id AND history.task_id = forecast.task_id
          ), 0) + 1 AS revision
        FROM projects.project_task_forecasts forecast
        WHERE forecast.organization_id = ${context.organizationId} AND forecast.task_id = ${taskId}
          AND forecast.reported_at <= ${context.now}
      )
      SELECT forecast_completion_date AS "forecastCompletionDate",
        COALESCE(recorded_at <= ${context.now}, false) AS recorded
      FROM revisions
      ORDER BY reported_at DESC, revision DESC
      LIMIT 1
    `);
    const forecast = result.rows[0];
    return forecast && {
      forecastCompletionDate: calendarDate(forecast.forecastCompletionDate),
      recorded: forecast.recorded,
    };
  }

}
