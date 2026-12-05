import { err, ok, type Result } from '@wyatt/kernel';

export type EmployeeProfileStatus = 'active' | 'ended';

export interface EmployeeProfileStatusTransition {
  readonly previousStatus: 'active';
  readonly status: 'ended';
  readonly effectiveDate: string;
}

export function decideEmployeeProfileStatusChange(
  currentStatus: EmployeeProfileStatus | null,
  requestedStatus: EmployeeProfileStatus,
  effectiveDate: string,
): Result<EmployeeProfileStatusTransition> {
  if (requestedStatus !== 'ended' || !isDateOnly(effectiveDate)) {
    return err({ code: 'invalid_input' });
  }
  if (currentStatus !== 'active') return err({ code: 'conflict' });
  return ok({ previousStatus: 'active', status: 'ended', effectiveDate });
}

export function isDateOnly(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}
