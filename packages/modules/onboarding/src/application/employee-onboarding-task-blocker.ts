import { err, ok, type ExecutionContext } from '@wyatt/kernel';

export type ReportOnboardingTaskBlockerInput = { reportId: string; actionNumber: number; reason: string };
export type RespondToOnboardingTaskBlockerInput = {
  reportId: string; employeePrincipalId: string; nextStep: string; affectsStart: boolean;
};
export type OnboardingTaskBlocker = ReportOnboardingTaskBlockerInput & {
  employeePrincipalId: string;
  responsiblePrincipalId: string;
  nextStep: string | null;
  affectsStart: boolean | null;
};

export interface OnboardingTaskBlockerRepository {
  submit(context: ExecutionContext, report: ReportOnboardingTaskBlockerInput): Promise<void>;
  readOwn(context: ExecutionContext, id: string): Promise<OnboardingTaskBlocker | undefined>;
  listAssigned(context: ExecutionContext): Promise<readonly OnboardingTaskBlocker[]>;
  respond(context: ExecutionContext, input: RespondToOnboardingTaskBlockerInput): Promise<boolean>;
}

function fields(input: unknown) {
  return input && typeof input === 'object' ? input as Record<string, unknown> : {};
}

function readId(id: unknown) {
  return typeof id === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id) ? id : undefined;
}

function text(value: unknown, max: number) {
  return typeof value === 'string' && value.length <= max && !value.includes('\0') ? value.trim() || undefined : undefined;
}

function canRespond(context: ExecutionContext) {
  return context.principal.kind === 'user' && context.principal.permissions.includes('onboarding.employee.prepare');
}

export async function reportOwnOnboardingTaskBlocker(context: ExecutionContext, input: unknown, repository: OnboardingTaskBlockerRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const { reportId: id, actionNumber, reason: message } = fields(input);
  const reportId = readId(id);
  const reason = text(message, 1000);
  if (!reportId || !reason || typeof actionNumber !== 'number' || !Number.isInteger(actionNumber) || actionNumber < 1 || actionNumber > 50) {
    return err({ code: 'invalid_input' });
  }
  await repository.submit(context, { reportId, actionNumber, reason });
  const report = await repository.readOwn(context, reportId);
  return report?.actionNumber === actionNumber && report.reason === reason ? ok(report) : err({ code: 'conflict' });
}

export async function getOwnOnboardingTaskBlocker(context: ExecutionContext, input: unknown, repository: OnboardingTaskBlockerRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const id = readId(fields(input).reportId);
  if (!id) return err({ code: 'invalid_input' });
  const report = await repository.readOwn(context, id);
  return report ? ok(report) : err({ code: 'not_found' });
}

export async function listAssignedOnboardingTaskBlockers(context: ExecutionContext, repository: OnboardingTaskBlockerRepository) {
  return canRespond(context) ? ok(await repository.listAssigned(context)) : err({ code: 'forbidden' });
}

export async function respondToOnboardingTaskBlocker(context: ExecutionContext, input: unknown, repository: OnboardingTaskBlockerRepository) {
  if (!canRespond(context)) return err({ code: 'forbidden' });
  const data = fields(input);
  const reportId = readId(data.reportId);
  const employeePrincipalId = text(data.employeePrincipalId, 200);
  const nextStep = text(data.nextStep, 1000);
  const { affectsStart } = data;
  if (!reportId || !employeePrincipalId || !nextStep || typeof affectsStart !== 'boolean') return err({ code: 'invalid_input' });
  return await repository.respond(context, { reportId, employeePrincipalId, nextStep, affectsStart })
    ? ok(true as const) : err({ code: 'conflict' });
}
