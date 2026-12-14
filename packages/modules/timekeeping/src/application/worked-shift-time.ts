import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { WorkedShiftTimeReview } from '../contracts.js';

export interface WorkedShiftTimeRepository {
  confirmDisplayPolicy(context: ExecutionContext, timeZone: string): Promise<boolean>;
  findOwnShiftTime(context: ExecutionContext, id: string): Promise<{
    timeZone: string;
    startedAt: Date;
    endedAt: Date;
    unpaidBreakMinutes: number;
  } | undefined>;
}

function normalizeTimeZone(input: unknown): string | undefined {
  if (typeof input !== 'string' || !/^[A-Za-z][A-Za-z0-9_+/-]*$/.test(input)) return undefined;
  try {
    return new Intl.DateTimeFormat('en', { timeZone: input }).resolvedOptions().timeZone;
  } catch (error) {
    if (error instanceof RangeError) return undefined;
    throw error;
  }
}

export async function confirmShiftDisplayPolicy(
  context: ExecutionContext,
  input: unknown,
  repository: WorkedShiftTimeRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('timekeeping.shift.display_policy.confirm')) {
    return err({ code: 'forbidden' });
  }
  const timeZone = input && typeof input === 'object' && 'timeZone' in input ? normalizeTimeZone(input.timeZone) : undefined;
  if (!timeZone) return err({ code: 'invalid_input' });
  const confirmed = await repository.confirmDisplayPolicy(context, timeZone);
  return confirmed ? ok(true) : err({ code: 'conflict' });
}

function localTime(formatter: Intl.DateTimeFormat, value: Date): WorkedShiftTimeReview['start'] {
  const parts = Object.fromEntries(formatter.formatToParts(value).map(part => [part.type, part.value]));
  return {
    localDateTime: `${parts.year.padStart(4, '0')}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}.${parts.fractionalSecond}`,
    utcOffset: parts.timeZoneName === 'GMT' ? '+00:00' : parts.timeZoneName.slice(3),
  };
}

export async function getOwnWorkedShiftTime(
  context: ExecutionContext,
  input: unknown,
  repository: WorkedShiftTimeRepository,
): Promise<Result<WorkedShiftTimeReview>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('timekeeping.shift.time.read.own')) {
    return err({ code: 'forbidden' });
  }
  const workedShiftId = input && typeof input === 'object' && 'workedShiftId' in input ? input.workedShiftId : undefined;
  if (typeof workedShiftId !== 'string' || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(workedShiftId)) {
    return err({ code: 'invalid_input' });
  }
  const shift = await repository.findOwnShiftTime(context, workedShiftId);
  if (!shift) return err({ code: 'not_found' });
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: shift.timeZone,
    timeZoneName: 'longOffset',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hourCycle: 'h23',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    fractionalSecondDigits: 3,
  });
  return ok({
    workedShiftId, timeZone: shift.timeZone,
    start: localTime(formatter, shift.startedAt), end: localTime(formatter, shift.endedAt),
    elapsedMinutes: (shift.endedAt.getTime() - shift.startedAt.getTime()) / 60_000,
    unpaidBreakMinutes: shift.unpaidBreakMinutes,
  });
}
