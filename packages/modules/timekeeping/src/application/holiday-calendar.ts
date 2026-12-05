import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { OwnHolidayCalendar, RecordPublicHolidayInput, ReviewOwnScheduleInput } from '../contracts.js';
import { isCalendarDate } from './schedule-input.ts';

export interface HolidayCalendarRepository {
  record(context: ExecutionContext, input: RecordPublicHolidayInput): Promise<boolean>;
  listOwn(context: ExecutionContext, input: ReviewOwnScheduleInput): Promise<OwnHolidayCalendar['holidays']>;
}

export async function recordPublicHoliday(
  context: ExecutionContext,
  input: unknown,
  repository: HolidayCalendarRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('timekeeping.holiday.record')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { date, label, affectsScheduledWork } = input as Record<string, unknown>;
  if (typeof date !== 'string' || !isCalendarDate(date) || typeof label !== 'string' ||
      !label.trim() || /[\u0000-\u001f\u007f]/.test(label) || typeof affectsScheduledWork !== 'boolean') {
    return err({ code: 'invalid_input' });
  }
  const recorded = await repository.record(context, { date, label: label.trim(), affectsScheduledWork });
  return recorded ? ok(true) : err({ code: 'conflict' });
}

export async function getOwnHolidayCalendar(
  context: ExecutionContext,
  input: unknown,
  repository: HolidayCalendarRepository,
): Promise<Result<OwnHolidayCalendar>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('timekeeping.holiday.read.own')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { startDate, endDate } = input as Record<string, unknown>;
  if (typeof startDate !== 'string' || !isCalendarDate(startDate) ||
      typeof endDate !== 'string' || !isCalendarDate(endDate) || startDate > endDate) {
    return err({ code: 'invalid_input' });
  }
  const selection = { startDate, endDate };
  return ok({ ...selection, holidays: await repository.listOwn(context, selection) });
}
