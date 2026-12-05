import { err, ok, type ExecutionContext } from '@wyatt/kernel';

type WorkerField = 'start_date' | 'role' | 'work_location';
export type ConfigureOnboardingTriggerInput = { workerField: WorkerField };
export type EvaluateOnboardingTriggerInput = {
  conditionId: string;
  field: string;
  previousValue: string | null;
  currentValue: string | null;
};
export type OnboardingTriggerMatch = { workerField: WorkerField; matched: boolean };

export type OnboardingTriggerOversight = { ownerPrincipalId: string; status: 'active' | 'suspended' };
export type OnboardingTriggerConditionInput = { conditionId: string };
export type SuspendOnboardingTriggerInput = OnboardingTriggerConditionInput & { expectedOwnerPrincipalId: string };

export interface OnboardingTriggerConditionRepository {
  findOversight(context: ExecutionContext, id: string): Promise<OnboardingTriggerOversight | undefined>;
  suspend(context: ExecutionContext, input: SuspendOnboardingTriggerInput): Promise<OnboardingTriggerOversight | undefined>;
  restore(context: ExecutionContext, id: string): Promise<OnboardingTriggerOversight | undefined>;
  create(context: ExecutionContext, input: ConfigureOnboardingTriggerInput): Promise<string>;
  findField(context: ExecutionContext, id: string): Promise<WorkerField | undefined>;
}

const CONDITION_ID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function readConditionId(input: unknown) {
  const id = input && typeof input === 'object' && 'conditionId' in input ? input.conditionId : undefined;
  return typeof id === 'string' && CONDITION_ID.test(id) ? id : undefined;
}

function canRecover(context: ExecutionContext) {
  return context.principal.kind === 'user' && context.principal.permissions.includes('onboarding.trigger.oversight.manage');
}

function canConfigure(context: ExecutionContext) {
  return context.principal.kind === 'user' && context.principal.permissions.includes('onboarding.trigger.configure');
}

function validFieldValue(value: unknown): value is string | null {
  return value === null || (typeof value === 'string' && value.length <= 1000 && !value.includes('\0'));
}

export async function configureOnboardingTrigger(context: ExecutionContext, input: unknown, repository: OnboardingTriggerConditionRepository) {
  if (!canConfigure(context)) return err({ code: 'forbidden' });
  const workerField = input && typeof input === 'object' && 'workerField' in input ? input.workerField : undefined;
  if (workerField !== 'start_date' && workerField !== 'role' && workerField !== 'work_location') {
    return err({ code: 'invalid_input' });
  }
  return ok(await repository.create(context, { workerField }));
}

export async function evaluateOnboardingTrigger(context: ExecutionContext, input: unknown, repository: OnboardingTriggerConditionRepository) {
  if (!canConfigure(context)) return err({ code: 'forbidden' });
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { conditionId, field, previousValue, currentValue } = input as Record<string, unknown>;
  if (typeof conditionId !== 'string' || !CONDITION_ID.test(conditionId)
      || typeof field !== 'string' || !/^[a-z][a-z0-9_]{0,63}$/.test(field)
      || !validFieldValue(previousValue) || !validFieldValue(currentValue)) {
    return err({ code: 'invalid_input' });
  }
  const workerField = await repository.findField(context, conditionId);
  if (!workerField) return err({ code: 'not_found' });
  return ok({ workerField, matched: field === workerField && previousValue !== currentValue });
}

export async function getOnboardingTriggerOversight(context: ExecutionContext, input: unknown, repository: OnboardingTriggerConditionRepository) {
  if (!canRecover(context)) return err({ code: 'forbidden' });
  const id = readConditionId(input);
  if (!id) return err({ code: 'invalid_input' });
  const oversight = await repository.findOversight(context, id);
  return oversight ? ok(oversight) : err({ code: 'not_found' });
}

export async function suspendOnboardingTriggerOversight(context: ExecutionContext, input: unknown, repository: OnboardingTriggerConditionRepository) {
  if (!canRecover(context)) return err({ code: 'forbidden' });
  const conditionId = readConditionId(input);
  const owner = input && typeof input === 'object' && 'expectedOwnerPrincipalId' in input ? input.expectedOwnerPrincipalId : undefined;
  if (!conditionId || typeof owner !== 'string' || !owner || owner.length > 200 || owner.includes('\0')) return err({ code: 'invalid_input' });
  const oversight = await repository.suspend(context, { conditionId, expectedOwnerPrincipalId: owner });
  return oversight ? ok(oversight) : err({ code: 'conflict' });
}

export async function restoreOnboardingTriggerOversight(context: ExecutionContext, input: unknown, repository: OnboardingTriggerConditionRepository) {
  if (!canRecover(context) || !canConfigure(context)) return err({ code: 'forbidden' });
  const id = readConditionId(input);
  if (!id) return err({ code: 'invalid_input' });
  const oversight = await repository.restore(context, id);
  return oversight ? ok(oversight) : err({ code: 'conflict' });
}
