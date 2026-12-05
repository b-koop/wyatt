import { err, ok, type ExecutionContext } from '@wyatt/kernel';

type RequiredAction = { name: string; instructions: string; dependsOnStartDate?: boolean; employeeCompletable?: boolean };
export type PrepareEmployeeOnboardingInput = {
  employeePrincipalId: string;
  employmentApprovalReference: string;
  startsOn: string;
  requiredActions: readonly RequiredAction[];
};
export type EmployeeOnboardingInstructions = { startsOn: string; nextRequiredAction: RequiredAction | null };

export type ApproveEmployeeOnboardingStartChangeInput = {
  employeePrincipalId: string; previousStart: string; revisedStart: string; approvalReference: string;
};

export type EmployeeOnboardingStartChange = {
  previousStart: string; revisedStart: string; actionsNeedingReview: readonly string[];
};

export type SubmitEmployeeOnboardingFulfillmentInput = {
  employeePrincipalId: string;
  kind: 'access' | 'equipment';
  item: string;
  approvalReference: string;
  fulfillmentContact: string;
};

export type EmployeeOnboardingFulfillment = Pick<SubmitEmployeeOnboardingFulfillmentInput, 'kind' | 'item' | 'fulfillmentContact'> & {
  status: 'awaiting_fulfillment';
};

type OnboardingActionStatus = 'completed' | 'outstanding' | 'blocked';
export type RecordEmployeeOnboardingProgressInput = {
  employeePrincipalId: string;
  actionNumber: number;
  status: OnboardingActionStatus;
};

export type EmployeeOnboardingProgress = {
  employeePrincipalId: string;
  actions: readonly { actionNumber: number; name: string; status: OnboardingActionStatus }[];
};

export type SendEmployeeOnboardingReminderInput = { reminderId: string; employeePrincipalId: string };
export type EmployeeOnboardingReminder = SendEmployeeOnboardingReminderInput & {
  outstandingActions: readonly string[];
  status: 'available_in_app';
};

export type EmployeeOnboardingStatusReport = {
  employees: number;
  completed: number;
  outstanding: number;
  blocked: number;
};

export interface EmployeeOnboardingPlanRepository {
  summarizeProgress(context: ExecutionContext): Promise<EmployeeOnboardingStatusReport>;
  sendReminder(context: ExecutionContext, input: SendEmployeeOnboardingReminderInput): Promise<EmployeeOnboardingReminder | undefined>;
  listOwnReminders(context: ExecutionContext): Promise<readonly EmployeeOnboardingReminder[]>;
  recordProgress(context: ExecutionContext, input: RecordEmployeeOnboardingProgressInput, ownCompletion?: boolean): Promise<boolean>;
  findProgress(context: ExecutionContext, employeePrincipalId: string): Promise<EmployeeOnboardingProgress | undefined>;
  submitFulfillment(context: ExecutionContext, input: SubmitEmployeeOnboardingFulfillmentInput): Promise<string | undefined>;
  findFulfillment(context: ExecutionContext, id: string): Promise<EmployeeOnboardingFulfillment | undefined>;
  approveStartChange(context: ExecutionContext, input: ApproveEmployeeOnboardingStartChangeInput): Promise<string | undefined>;
  recordStartChange(context: ExecutionContext, changeId: string): Promise<EmployeeOnboardingStartChange | undefined>;
  prepare(context: ExecutionContext, plan: PrepareEmployeeOnboardingInput): Promise<boolean>;
  findOwnInstructions(context: ExecutionContext): Promise<EmployeeOnboardingInstructions | undefined>;
}

function text(input: unknown, max: number) {
  return typeof input === 'string' && input.length <= max && !input.includes('\0') ? input.trim() || undefined : undefined;
}

function readDate(input: unknown) {
  if (typeof input !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(input) || input.startsWith('0000')) return undefined;
  const date = new Date(`${input}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === input ? input : undefined;
}

export async function prepareEmployeeOnboarding(context: ExecutionContext, input: unknown, repository: EmployeeOnboardingPlanRepository) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('onboarding.employee.prepare')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const data = input as Record<string, unknown>;
  const employeePrincipalId = text(data.employeePrincipalId, 200);
  const employmentApprovalReference = text(data.employmentApprovalReference, 200);
  const startsOn = readDate(data.startsOn);
  if (!employeePrincipalId || !employmentApprovalReference || !startsOn ||
      !Array.isArray(data.requiredActions) || !data.requiredActions.length || data.requiredActions.length > 50) {
    return err({ code: 'invalid_input' });
  }
  const requiredActions: RequiredAction[] = [];
  for (const action of data.requiredActions) {
    if (!action || typeof action !== 'object') return err({ code: 'invalid_input' });
    const name = text(action.name, 200);
    const instructions = text(action.instructions, 1000);
    const { dependsOnStartDate, employeeCompletable } = action;
    if (!name || !instructions || (dependsOnStartDate !== undefined && typeof dependsOnStartDate !== 'boolean')
        || (employeeCompletable !== undefined && typeof employeeCompletable !== 'boolean')) {
      return err({ code: 'invalid_input' });
    }
    requiredActions.push({ name, instructions, dependsOnStartDate, employeeCompletable });
  }
  return await repository.prepare(context, { employeePrincipalId, employmentApprovalReference, startsOn, requiredActions })
    ? ok(true as const) : err({ code: 'conflict' });
}

export async function getOwnEmployeeOnboardingInstructions(context: ExecutionContext, repository: EmployeeOnboardingPlanRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const instructions = await repository.findOwnInstructions(context);
  return instructions ? ok(instructions) : err({ code: 'not_found' });
}

export async function approveEmployeeOnboardingStartChange(context: ExecutionContext, input: unknown, repository: EmployeeOnboardingPlanRepository) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('onboarding.employee.start_change.approve')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const data = input as Record<string, unknown>;
  const employeePrincipalId = text(data.employeePrincipalId, 200);
  const approvalReference = text(data.approvalReference, 200);
  const previousStart = readDate(data.previousStart);
  const revisedStart = readDate(data.revisedStart);
  if (!employeePrincipalId || !approvalReference || !previousStart || !revisedStart || previousStart === revisedStart) {
    return err({ code: 'invalid_input' });
  }
  const id = await repository.approveStartChange(context, { employeePrincipalId, approvalReference, previousStart, revisedStart });
  return id ? ok(id) : err({ code: 'conflict' });
}

export async function recordEmployeeOnboardingStartChange(context: ExecutionContext, input: unknown, repository: EmployeeOnboardingPlanRepository) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('onboarding.employee.start_change.record')) {
    return err({ code: 'forbidden' });
  }
  const id = input && typeof input === 'object' && 'changeId' in input ? input.changeId : undefined;
  if (typeof id !== 'string' || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) return err({ code: 'invalid_input' });
  const change = await repository.recordStartChange(context, id);
  return change ? ok(change) : err({ code: 'conflict' });
}

export async function submitEmployeeOnboardingFulfillment(context: ExecutionContext, input: unknown, repository: EmployeeOnboardingPlanRepository) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('onboarding.employee.fulfillment.submit')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const data = input as Record<string, unknown>;
  const { kind } = data;
  const employeePrincipalId = text(data.employeePrincipalId, 200);
  const item = text(data.item, 200);
  const approvalReference = text(data.approvalReference, 200);
  const fulfillmentContact = text(data.fulfillmentContact, 200);
  if (!employeePrincipalId || !item || !approvalReference || !fulfillmentContact || (kind !== 'access' && kind !== 'equipment')) {
    return err({ code: 'invalid_input' });
  }
  const id = await repository.submitFulfillment(context, { employeePrincipalId, kind, item, approvalReference, fulfillmentContact });
  return id ? ok(id) : err({ code: 'conflict' });
}

export async function getEmployeeOnboardingFulfillment(context: ExecutionContext, input: unknown, repository: EmployeeOnboardingPlanRepository) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('onboarding.employee.fulfillment.submit')) {
    return err({ code: 'forbidden' });
  }
  const id = input && typeof input === 'object' && 'requestId' in input ? input.requestId : undefined;
  if (typeof id !== 'string' || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) return err({ code: 'invalid_input' });
  const request = await repository.findFulfillment(context, id);
  return request ? ok(request) : err({ code: 'not_found' });
}

export async function recordEmployeeOnboardingProgress(context: ExecutionContext, input: unknown, repository: EmployeeOnboardingPlanRepository) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('onboarding.employee.progress.record')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const data = input as Record<string, unknown>;
  const { actionNumber, status } = data;
  const employeePrincipalId = text(data.employeePrincipalId, 200);
  if (!employeePrincipalId || typeof actionNumber !== 'number' || !Number.isInteger(actionNumber)
      || actionNumber < 1 || actionNumber > 50 || (status !== 'completed' && status !== 'outstanding' && status !== 'blocked')) {
    return err({ code: 'invalid_input' });
  }
  return await repository.recordProgress(context, { employeePrincipalId, actionNumber, status })
    ? ok(true as const) : err({ code: 'conflict' });
}

export async function getEmployeeOnboardingProgress(context: ExecutionContext, input: unknown, repository: EmployeeOnboardingPlanRepository) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('onboarding.employee.progress.read')) {
    return err({ code: 'forbidden' });
  }
  const employeePrincipalId = input && typeof input === 'object' && 'employeePrincipalId' in input
    ? text(input.employeePrincipalId, 200) : undefined;
  if (!employeePrincipalId) return err({ code: 'invalid_input' });
  const progress = await repository.findProgress(context, employeePrincipalId);
  return progress ? ok(progress) : err({ code: 'not_found' });
}

export async function sendEmployeeOnboardingReminder(context: ExecutionContext, input: unknown, repository: EmployeeOnboardingPlanRepository) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('onboarding.employee.reminder.send')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const data = input as Record<string, unknown>;
  const { reminderId } = data;
  const employeePrincipalId = text(data.employeePrincipalId, 200);
  if (!employeePrincipalId || typeof reminderId !== 'string' || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(reminderId)) {
    return err({ code: 'invalid_input' });
  }
  const reminder = await repository.sendReminder(context, { reminderId, employeePrincipalId });
  return reminder ? ok(reminder) : err({ code: 'conflict' });
}

export async function listOwnEmployeeOnboardingReminders(context: ExecutionContext, repository: EmployeeOnboardingPlanRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  return ok(await repository.listOwnReminders(context));
}

export async function getEmployeeOnboardingStatusReport(context: ExecutionContext, repository: EmployeeOnboardingPlanRepository) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('onboarding.employee.progress.report')) {
    return err({ code: 'forbidden' });
  }
  return ok(await repository.summarizeProgress(context));
}

export async function completeOwnEmployeeOnboardingAction(context: ExecutionContext, input: unknown, repository: EmployeeOnboardingPlanRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const actionNumber = input && typeof input === 'object' && 'actionNumber' in input ? input.actionNumber : undefined;
  if (typeof actionNumber !== 'number' || !Number.isInteger(actionNumber) || actionNumber < 1 || actionNumber > 50) {
    return err({ code: 'invalid_input' });
  }
  return await repository.recordProgress(context, {
    employeePrincipalId: context.principal.id, actionNumber, status: 'completed',
  }, true) ? ok(true as const) : err({ code: 'conflict' });
}

export async function getOwnEmployeeOnboardingProgress(context: ExecutionContext, repository: EmployeeOnboardingPlanRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const progress = await repository.findProgress(context, context.principal.id);
  return progress ? ok(progress) : err({ code: 'not_found' });
}
