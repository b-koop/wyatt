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

export interface OnboardingTriggerConditionRepository {
  create(context: ExecutionContext, input: ConfigureOnboardingTriggerInput): Promise<string>;
  findField(context: ExecutionContext, id: string): Promise<WorkerField | undefined>;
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
  if (typeof conditionId !== 'string' || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(conditionId)
      || typeof field !== 'string' || !/^[a-z][a-z0-9_]{0,63}$/.test(field)
      || !validFieldValue(previousValue) || !validFieldValue(currentValue)) {
    return err({ code: 'invalid_input' });
  }
  const workerField = await repository.findField(context, conditionId);
  if (!workerField) return err({ code: 'not_found' });
  return ok({ workerField, matched: field === workerField && previousValue !== currentValue });
}
