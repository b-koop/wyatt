import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { OwnSchedule, ReviewOwnScheduleInput } from '../contracts.js';
import type { PublishedScheduleRepository } from './ports.js';

export async function getOwnSchedule(
  context: ExecutionContext,
  value: unknown,
  repository: PublishedScheduleRepository,
): Promise<Result<OwnSchedule>> {
  if (!isInput(value)) return err({ code: 'invalid_input' });
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('timekeeping.schedule.read.own')) {
    return err({ code: 'forbidden' });
  }

  const shifts = await repository.findAssignedShifts(
    context.organizationId,
    context.principal.id,
    value.startDate,
    value.endDate,
  );
  return ok({ shifts });
}

function isInput(value: unknown): value is ReviewOwnScheduleInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  if (typeof record.startDate !== 'string' || !isCalendarDate(record.startDate)) return false;
  if (typeof record.endDate !== 'string' || !isCalendarDate(record.endDate)) return false;
  return record.startDate <= record.endDate;
}

function isCalendarDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}
