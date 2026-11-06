export function isValidWorkedShiftValues(
  startedAt: unknown,
  endedAt: unknown,
  unpaidBreakMinutes: unknown,
): boolean {
  if (typeof startedAt !== 'string' || !isOffsetDateTime(startedAt)) return false;
  if (typeof endedAt !== 'string' || !isOffsetDateTime(endedAt)) return false;
  if (Date.parse(endedAt) <= Date.parse(startedAt)) return false;
  return Number.isInteger(unpaidBreakMinutes) && (unpaidBreakMinutes as number) >= 0;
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
