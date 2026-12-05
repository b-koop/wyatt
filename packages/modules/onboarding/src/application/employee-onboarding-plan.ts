import { err, ok, type ExecutionContext } from '@wyatt/kernel';

type RequiredAction = { name: string; instructions: string };
export type PrepareEmployeeOnboardingInput = {
  employeePrincipalId: string;
  employmentApprovalReference: string;
  startsOn: string;
  requiredActions: readonly RequiredAction[];
};
export type EmployeeOnboardingInstructions = { startsOn: string; nextRequiredAction: RequiredAction };

export interface EmployeeOnboardingPlanRepository {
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
    if (!name || !instructions) return err({ code: 'invalid_input' });
    requiredActions.push({ name, instructions });
  }
  return await repository.prepare(context, { employeePrincipalId, employmentApprovalReference, startsOn, requiredActions })
    ? ok(true as const) : err({ code: 'conflict' });
}

export async function getOwnEmployeeOnboardingInstructions(context: ExecutionContext, repository: EmployeeOnboardingPlanRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const instructions = await repository.findOwnInstructions(context);
  return instructions ? ok(instructions) : err({ code: 'not_found' });
}
