import { randomUUID } from 'node:crypto';
import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { ContractorOnboarding } from '../contracts.js';
import type { ContractorOnboardingProfileReader, ContractorOnboardingRepository } from './ports.js';

export const START_CONTRACTOR_ONBOARDING_PERMISSION = 'onboarding.start';

export async function startContractorOnboarding(
  context: ExecutionContext,
  input: unknown,
  repository: ContractorOnboardingRepository,
  profileReader: ContractorOnboardingProfileReader,
): Promise<Result<ContractorOnboarding>> {
  if (!context.principal.permissions.includes(START_CONTRACTOR_ONBOARDING_PERMISSION)) return err({ code: 'forbidden' });
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return err({ code: 'invalid_input' });
  const value = input as Record<string, unknown>;
  if (Object.keys(value).length !== 2 || typeof value.workState !== 'string' || !value.workState.trim()
    || typeof value.startDate !== 'string' || !isCalendarDate(value.startDate)) return err({ code: 'invalid_input' });
  const tasks = await profileReader.getForOrganization(context);
  if (!tasks.ok) return tasks;
  const saved = await repository.save({
    id: randomUUID(),
    organizationId: context.organizationId,
    contractorPrincipalId: context.principal.id,
    workState: value.workState.trim(),
    startDate: value.startDate,
    status: 'pending',
  });
  return saved ? ok({ ...saved, tasks: tasks.value }) : err({ code: 'internal' });
}

export function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  if (year === 0) return false;
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}
 
