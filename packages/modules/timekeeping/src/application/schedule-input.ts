import type { PublishScheduleInput } from '../contracts.js';

export function isScheduleInput(value: unknown): value is PublishScheduleInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const shifts = (value as Record<string, unknown>).shifts;
  return Array.isArray(shifts) && shifts.length > 0 && shifts.every(isShift);
}

function isShift(value: unknown): boolean {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const shift = value as Record<string, unknown>;
  return typeof shift.employeePrincipalId === 'string'
    && shift.employeePrincipalId.trim().length > 0
    && typeof shift.label === 'string'
    && shift.label.trim().length > 0
    && typeof shift.startsAtLocalTime === 'string'
    && isLocalTime(shift.startsAtLocalTime)
    && typeof shift.endsAtLocalTime === 'string'
    && isLocalTime(shift.endsAtLocalTime)
    && typeof shift.effectiveFrom === 'string'
    && isCalendarDate(shift.effectiveFrom)
    && typeof shift.effectiveThrough === 'string'
    && isCalendarDate(shift.effectiveThrough)
    && shift.effectiveFrom <= shift.effectiveThrough;
}

function isLocalTime(value: string): boolean {
  return /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(value);
}

export function isCalendarDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}
