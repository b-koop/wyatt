import { err, ok, type ExecutionContext } from '@wyatt/kernel';

export type ConfigureStartDateReminderInput = { daysFromStart: number; message: string };
export type StartDateReminderDraft = ConfigureStartDateReminderInput & {
  id: string;
  trigger: 'employee_start_date';
  workerGroup: 'employees_with_prepared_onboarding';
  status: 'draft';
};

export interface StartDateReminderDraftRepository {
  create(context: ExecutionContext, input: ConfigureStartDateReminderInput): Promise<string>;
  find(context: ExecutionContext, id: string): Promise<StartDateReminderDraft | undefined>;
}

function canConfigure(context: ExecutionContext) {
  return context.principal.kind === 'user' && context.principal.permissions.includes('onboarding.employee.reminder.configure');
}

export async function configureStartDateReminder(context: ExecutionContext, input: unknown, repository: StartDateReminderDraftRepository) {
  if (!canConfigure(context)) return err({ code: 'forbidden' });
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { daysFromStart, message } = input as Record<string, unknown>;
  if (typeof daysFromStart !== 'number' || !Number.isInteger(daysFromStart) || Math.abs(daysFromStart) > 365
      || typeof message !== 'string' || message.length > 2000 || message.includes('\0') || !message.trim()) {
    return err({ code: 'invalid_input' });
  }
  return ok(await repository.create(context, { daysFromStart, message: message.trim() }));
}

export async function getStartDateReminderDraft(context: ExecutionContext, input: unknown, repository: StartDateReminderDraftRepository) {
  if (!canConfigure(context)) return err({ code: 'forbidden' });
  const id = input && typeof input === 'object' && 'draftId' in input ? input.draftId : undefined;
  if (typeof id !== 'string' || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) return err({ code: 'invalid_input' });
  const draft = await repository.find(context, id);
  return draft ? ok(draft) : err({ code: 'not_found' });
}
