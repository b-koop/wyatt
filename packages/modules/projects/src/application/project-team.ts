import { err, ok, type ExecutionContext } from '@wyatt/kernel';
import { fields, readCalendarDate, readId, readText } from './input.ts';
import type { ProjectPlansRepository } from './project-plans.ts';

export const PROJECT_CAPACITY_CONFIRM_ACTION = 'projects.capacity.confirm';

export type RecordProjectTaskInput = {
  taskId: string;
  planId: string;
  title: string;
  ownerRole: string;
  estimatedEffortHours: number;
  startDate: string;
  endDate: string;
  milestoneIndex?: number;
};

export type ConfirmProjectMemberCapacityInput = {
  planId: string;
  memberPrincipalId: string;
  ownerRole: string;
  startDate: string;
  endDate: string;
  capacityHours: number;
};

export type AssignProjectTaskInput = { taskId: string; memberPrincipalId: string };
export type ProjectTask = Omit<RecordProjectTaskInput, 'milestoneIndex'> & {
  milestoneIndex: number | null;
  assignedMemberPrincipalId: string | null;
};
export type ProjectTaskForecastReview = {
  forecastCompletionDate: string;
  milestones: { name: string; targetDate: string; needsReview: true }[];
  capacityNeeds: { ownerRole: string; needsReview: true }[];
};
export type ReportProjectTaskDelayInput = { taskId: string; forecastCompletionDate: string };
export type AcknowledgeProjectTaskForecastInput = { taskId: string; forecastCompletionDate: string };
export type ProjectPlanTaskAssignment = {
  taskId: string;
  title: string;
  ownerRole: string;
  startDate: string;
  endDate: string;
  memberPrincipalId: string;
  estimatedEffortHours: number;
  confirmedCapacityHours: number;
};

type ProjectTaskAssignmentInput = AssignProjectTaskInput & { planId: string };

export interface ProjectTeamRepository {
  recordTask(context: ExecutionContext, input: RecordProjectTaskInput): Promise<boolean>;
  confirmCapacity(context: ExecutionContext, input: ConfirmProjectMemberCapacityInput): Promise<boolean>;
  assignTask(context: ExecutionContext, input: ProjectTaskAssignmentInput): Promise<'assigned' | 'not_found' | 'conflict'>;
  readTask(context: ExecutionContext, taskId: string): Promise<ProjectTask | undefined>;
  listAssignments(context: ExecutionContext, planId: string): Promise<ProjectPlanTaskAssignment[]>;
  reportTaskDelay(context: ExecutionContext, taskId: string, forecastCompletionDate: string): Promise<boolean>;
  recordTaskForecast(context: ExecutionContext, taskId: string, forecastCompletionDate: string): Promise<boolean>;
  readTaskForecast(context: ExecutionContext, taskId: string): Promise<{ forecastCompletionDate: string; recorded: boolean } | undefined>;
}

function userWith(context: ExecutionContext, permission: string) {
  return context.principal.kind === 'user' && context.principal.permissions.includes(permission);
}

function readWindow(data: Record<string, unknown>) {
  const startDate = readCalendarDate(data.startDate);
  const endDate = readCalendarDate(data.endDate);
  return startDate && endDate && startDate <= endDate ? { startDate, endDate } : undefined;
}

function readHours(value: unknown) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0 ? value : undefined;
}

export async function recordProjectTask(
  context: ExecutionContext, input: unknown, repository: ProjectTeamRepository, plans: Pick<ProjectPlansRepository, 'read'>,
) {
  if (!userWith(context, 'projects.plan.submit')) return err({ code: 'forbidden' });
  const data = fields(input);
  const taskId = readId(data.taskId);
  const planId = readId(data.planId);
  const title = readText(data.title);
  const ownerRole = readText(data.ownerRole);
  const estimatedEffortHours = readHours(data.estimatedEffortHours);
  const window = readWindow(data);
  const milestoneIndex = data.milestoneIndex === undefined
    ? undefined
    : typeof data.milestoneIndex === 'number' && Number.isSafeInteger(data.milestoneIndex) && data.milestoneIndex >= 0
      ? data.milestoneIndex : null;
  if (!taskId || !planId || !title || !ownerRole || estimatedEffortHours === undefined || !window
    || milestoneIndex === null) {
    return err({ code: 'invalid_input' });
  }
  const plan = await plans.read(context, planId);
  if (!plan) return err({ code: 'not_found' });
  if (plan.ownerPrincipalId !== context.principal.id) return err({ code: 'forbidden' });
  if (plan.status !== 'approved') return err({ code: 'conflict' });
  if (!plan.resourceNeeds.includes(ownerRole)) return err({ code: 'conflict' });
  if (milestoneIndex !== undefined && milestoneIndex >= plan.milestones.length) return err({ code: 'invalid_input' });
  const recorded = await repository.recordTask(context, {
    taskId, planId, title, ownerRole, estimatedEffortHours, ...window, milestoneIndex,
  });
  if (!recorded) return err({ code: 'conflict' });
  return ok(true as const);
}

export async function confirmProjectMemberCapacity(
  context: ExecutionContext, input: unknown, repository: ProjectTeamRepository, plans: Pick<ProjectPlansRepository, 'read'>,
) {
  if (!userWith(context, PROJECT_CAPACITY_CONFIRM_ACTION)) return err({ code: 'forbidden' });
  const data = fields(input);
  const planId = readId(data.planId);
  const memberPrincipalId = readText(data.memberPrincipalId);
  const ownerRole = readText(data.ownerRole);
  const capacityHours = readHours(data.capacityHours);
  const window = readWindow(data);
  if (!planId || !memberPrincipalId || !ownerRole || capacityHours === undefined || !window) return err({ code: 'invalid_input' });
  if (memberPrincipalId !== context.principal.id) return err({ code: 'forbidden' });
  const plan = await plans.read(context, planId);
  if (!plan) return err({ code: 'not_found' });
  if (plan.status !== 'approved') return err({ code: 'conflict' });
  if (!plan.resourceNeeds.includes(ownerRole)) return err({ code: 'conflict' });
  return await repository.confirmCapacity(context, { planId, memberPrincipalId, ownerRole, capacityHours, ...window })
    ? ok(true as const) : err({ code: 'conflict' });
}

export async function assignProjectTask(
  context: ExecutionContext, input: unknown, repository: ProjectTeamRepository, plans: Pick<ProjectPlansRepository, 'read'>,
) {
  if (!userWith(context, 'projects.plan.submit')) return err({ code: 'forbidden' });
  const data = fields(input);
  const taskId = readId(data.taskId);
  const memberPrincipalId = readText(data.memberPrincipalId);
  if (!taskId || !memberPrincipalId) return err({ code: 'invalid_input' });
  const task = await repository.readTask(context, taskId);
  if (!task) return err({ code: 'not_found' });
  const plan = await plans.read(context, task.planId);
  if (!plan) return err({ code: 'not_found' });
  if (plan.ownerPrincipalId !== context.principal.id) return err({ code: 'forbidden' });
  if (plan.status !== 'approved') return err({ code: 'conflict' });
  const result = await repository.assignTask(context, { taskId, memberPrincipalId, planId: task.planId });
  if (result === 'not_found') return err({ code: 'not_found' });
  return result === 'assigned' ? ok(true as const) : err({ code: 'conflict' });
}

export async function getProjectTask(
  context: ExecutionContext, input: unknown, repository: ProjectTeamRepository, plans: Pick<ProjectPlansRepository, 'read'>,
) {
  if (!userWith(context, 'projects.task.read')) {
    return err({ code: 'forbidden' });
  }
  const taskId = readId(fields(input).taskId);
  if (!taskId) return err({ code: 'invalid_input' });
  const task = await repository.readTask(context, taskId);
  if (!task) return err({ code: 'not_found' });
  if (task.assignedMemberPrincipalId === context.principal.id) return ok(task);
  if (!userWith(context, 'projects.plan.submit')) return err({ code: 'forbidden' });
  const plan = await plans.read(context, task.planId);
  if (!plan) return err({ code: 'not_found' });
  if (plan.ownerPrincipalId !== context.principal.id) return err({ code: 'forbidden' });
  return ok(task);
}

export async function getProjectPlanTaskAssignments(
  context: ExecutionContext, input: unknown, repository: ProjectTeamRepository, plans: Pick<ProjectPlansRepository, 'read'>,
) {
  if (context.principal.kind !== 'user'
    || !context.principal.permissions.some((permission) =>
      permission === 'projects.task.read' || permission === 'projects.plan.submit' || permission === 'projects.plan.review')) {
    return err({ code: 'forbidden' });
  }
  const planId = readId(fields(input).planId);
  if (!planId) return err({ code: 'invalid_input' });
  const plan = await plans.read(context, planId);
  if (!plan) return err({ code: 'not_found' });
  if (plan.ownerPrincipalId !== context.principal.id && !context.principal.permissions.includes('projects.plan.review')) {
    return err({ code: 'forbidden' });
  }
  return ok(await repository.listAssignments(context, planId));
}
export async function reportProjectTaskDelay(context: ExecutionContext, input: unknown, repository: ProjectTeamRepository) {
  if (!userWith(context, 'projects.task.report_delay')) return err({ code: 'forbidden' });
  const data = fields(input);
  const taskId = readId(data.taskId);
  const forecastCompletionDate = readCalendarDate(data.forecastCompletionDate);
  if (!taskId || !forecastCompletionDate) return err({ code: 'invalid_input' });
  const task = await repository.readTask(context, taskId);
  if (!task) return err({ code: 'not_found' });
  if (task.assignedMemberPrincipalId !== context.principal.id) return err({ code: 'forbidden' });
  const today = context.now.toISOString().slice(0, 10);
  if (forecastCompletionDate <= task.endDate || forecastCompletionDate < today) return err({ code: 'invalid_input' });
  return await repository.reportTaskDelay(context, taskId, forecastCompletionDate) ? ok(true as const) : err({ code: 'conflict' });
}

export async function acknowledgeProjectTaskForecast(
  context: ExecutionContext, input: unknown, repository: ProjectTeamRepository, plans: Pick<ProjectPlansRepository, 'read'>,
) {
  if (!userWith(context, 'projects.plan.submit')) return err({ code: 'forbidden' });
  const data = fields(input);
  const taskId = readId(data.taskId);
  const forecastCompletionDate = readCalendarDate(data.forecastCompletionDate);
  if (!taskId || !forecastCompletionDate) return err({ code: 'invalid_input' });
  const task = await repository.readTask(context, taskId);
  if (!task) return err({ code: 'not_found' });
  const plan = await plans.read(context, task.planId);
  if (!plan) return err({ code: 'not_found' });
  if (plan.ownerPrincipalId !== context.principal.id) return err({ code: 'forbidden' });
  return await repository.recordTaskForecast(context, taskId, forecastCompletionDate) ? ok(true as const) : err({ code: 'conflict' });
}

export async function getProjectTaskForecastReview(
  context: ExecutionContext, input: unknown, repository: ProjectTeamRepository, plans: Pick<ProjectPlansRepository, 'read'>,
) {
  if (!userWith(context, 'projects.plan.submit')) return err({ code: 'forbidden' });
  const taskId = readId(fields(input).taskId);
  if (!taskId) return err({ code: 'invalid_input' });
  const task = await repository.readTask(context, taskId);
  if (!task) return err({ code: 'not_found' });
  const plan = await plans.read(context, task.planId);
  if (!plan) return err({ code: 'not_found' });
  if (plan.ownerPrincipalId !== context.principal.id) return err({ code: 'forbidden' });
  const forecast = await repository.readTaskForecast(context, taskId);
  if (!forecast) return err({ code: 'not_found' });
  if (!forecast.recorded) return err({ code: 'conflict' });
  const milestone = task.milestoneIndex === null ? undefined : plan.milestones[task.milestoneIndex];
  return ok({
    forecastCompletionDate: forecast.forecastCompletionDate,
    milestones: milestone ? [{ ...milestone, needsReview: true as const }] : [],
    capacityNeeds: [{ ownerRole: task.ownerRole, needsReview: true as const }],
  });
}
