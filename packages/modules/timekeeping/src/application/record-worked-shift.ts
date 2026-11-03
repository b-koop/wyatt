import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { RecordWorkedShiftInput, WorkedShift } from '../contracts.js';
import type { WorkedShiftRepository } from './ports.js';

export async function recordWorkedShift(
  context: ExecutionContext,
  value: unknown,
  repository: WorkedShiftRepository,
): Promise<Result<WorkedShift>> {
  if (!isInput(value)) return err({ code: 'invalid_input' });
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('timekeeping.shift.record')) {
    return err({ code: 'forbidden' });
  }

  const input: RecordWorkedShiftInput = {
    startedAt: value.startedAt,
    endedAt: value.endedAt,
    unpaidBreakMinutes: value.unpaidBreakMinutes ?? 0,
  };
  return ok(await repository.create(
    context.organizationId,
    context.principal.id,
    input,
    new Date(context.now),
  ));
}

function isInput(value: unknown): value is RecordWorkedShiftInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  if (typeof record.startedAt !== 'string' || !isOffsetDateTime(record.startedAt)) return false;
  if (typeof record.endedAt !== 'string' || !isOffsetDateTime(record.endedAt)) return false;
  if (Date.parse(record.endedAt) <= Date.parse(record.startedAt)) return false;
  return record.unpaidBreakMinutes === undefined
    || (Number.isInteger(record.unpaidBreakMinutes) && (record.unpaidBreakMinutes as number) >= 0);
}

function isOffsetDateTime(value: string): boolean {
  const match = /^(\d{4}-\d{2}-\d{2})T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,9})?(?:Z|[+-](?:(?:0\d|1[0-3]):[0-5]\d|14:00))$/.exec(value);
  if (!match || !isCalendarDate(match[1]!)) return false;
  return Number.isFinite(Date.parse(value));
}

function isCalendarDate(value: string): boolean {
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year!, month! - 1, day!));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month! - 1 && date.getUTCDate() === day;
}
