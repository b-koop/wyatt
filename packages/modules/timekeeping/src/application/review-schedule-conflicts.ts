import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { ApprovedScheduleTimeAway, PublishShiftInput, ScheduleConflict, ScheduleConflictReview } from '../contracts.js';
import { isCalendarDate, isScheduleInput } from './schedule-input.ts';

function isApprovedTimeAway(value: unknown): value is ApprovedScheduleTimeAway {
  if (!value || typeof value !== 'object') return false;
  const { reference, employeePrincipalId, startDate, endDate } = value as Record<string, unknown>;
  return typeof reference === 'string' && reference.trim().length > 0 &&
    typeof employeePrincipalId === 'string' && employeePrincipalId.trim().length > 0 &&
    typeof startDate === 'string' && isCalendarDate(startDate) &&
    typeof endDate === 'string' && isCalendarDate(endDate) && startDate <= endDate;
}

function dayNumber(date: string): number {
  return Date.parse(date) / 86_400_000;
}

function minutes(time: string): number {
  return Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
}

const minutesPerDay = 1440;

function toWindow(shift: PublishShiftInput) {
  const start = minutes(shift.startsAtLocalTime);
  const end = minutes(shift.endsAtLocalTime);
  return {
    employee: shift.employeePrincipalId,
    firstDay: dayNumber(shift.effectiveFrom),
    lastDay: dayNumber(shift.effectiveThrough),
    start,
    end: end < start ? end + minutesPerDay : end,
  };
}

function overlappingShifts(first: ReturnType<typeof toWindow>, second: ReturnType<typeof toWindow>): boolean {
  if (first.employee !== second.employee) return false;
  // Overnight shifts may overlap a shift beginning on the adjacent day.
  return [-1, 0, 1].some(offset => {
    const shiftMinutes = offset * minutesPerDay;
    return first.firstDay <= second.lastDay - offset && second.firstDay - offset <= first.lastDay &&
      first.start < second.end + shiftMinutes && second.start + shiftMinutes < first.end;
  });
}

export function reviewScheduleConflicts(context: ExecutionContext, input: unknown): Result<ScheduleConflictReview> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('timekeeping.schedule.review_conflicts')) {
    return err({ code: 'forbidden' });
  }
  if (!isScheduleInput(input) || input.shifts.some(shift => shift.startsAtLocalTime === shift.endsAtLocalTime)) {
    return err({ code: 'invalid_input' });
  }
  const timeAway = 'approvedTimeAway' in input ? input.approvedTimeAway : [];
  if (!Array.isArray(timeAway) || !timeAway.every(isApprovedTimeAway)) return err({ code: 'invalid_input' });

  const windows = input.shifts.map(toWindow);
  const conflicts: ScheduleConflict[] = [];
  for (const [index, shift] of windows.entries()) {
    for (let nextIndex = index + 1; nextIndex < windows.length; nextIndex += 1) {
      const other = windows[nextIndex];
      if (other && overlappingShifts(shift, other)) {
        conflicts.push({ kind: 'overlapping_shifts', firstShiftIndex: index, secondShiftIndex: nextIndex });
      }
    }
    for (const absence of timeAway) {
      const touchesNextDay = shift.end > minutesPerDay;
      const lastOccupiedDay = shift.lastDay + (touchesNextDay ? 1 : 0);
      if (shift.employee === absence.employeePrincipalId &&
          shift.firstDay <= dayNumber(absence.endDate) && dayNumber(absence.startDate) <= lastOccupiedDay) {
        conflicts.push({ kind: 'approved_time_away', shiftIndex: index, timeAwayReference: absence.reference });
      }
    }
  }
  return ok({ conflicts });
}
