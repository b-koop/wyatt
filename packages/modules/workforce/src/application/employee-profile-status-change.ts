import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { EmployeeProfileStatus, EmployeeProfileStatusTransition } from '../domain/employee-profile-status.ts';
import { decideEmployeeProfileStatusChange, isDateOnly } from '../domain/employee-profile-status.ts';

export const RECORD_EMPLOYEE_PROFILE_STATUS_CHANGE_PERMISSION = 'workforce.employee_profile.status.update';
export const READ_EMPLOYEE_PROFILE_STATUS_HISTORY_PERMISSION = 'workforce.employee_profile.status_history.read';

export interface EmployeeProfileStatusChangeInput {
  readonly profileId: string;
  readonly status: 'ended';
  readonly effectiveDate: string;
  readonly decisionDate?: string;
}

export interface EmployeeProfileStatusChange extends EmployeeProfileStatusTransition {
  readonly id: string;
  readonly profileId: string;
  readonly recordedAt: Date;
  readonly decisionDate?: string;
  readonly affectedAssignmentIds?: readonly string[];
}

export interface EmployeeProfileStatusChangeRepository {
  getStatusForUpdate(
    organizationId: ExecutionContext['organizationId'],
    profileId: string,
  ): Promise<EmployeeProfileStatus | null | undefined>;
  record(
    organizationId: ExecutionContext['organizationId'],
    profileId: string,
    transition: EmployeeProfileStatusTransition,
    recordedAt: Date,
    decisionDate?: string,
  ): Promise<EmployeeProfileStatusChange | undefined>;
  listHistory(
    organizationId: ExecutionContext['organizationId'],
    profileId: string,
  ): Promise<readonly EmployeeProfileStatusChange[]>;
}

export async function recordEmployeeProfileStatusChange(
  context: ExecutionContext,
  input: EmployeeProfileStatusChangeInput,
  repository: EmployeeProfileStatusChangeRepository,
): Promise<Result<EmployeeProfileStatusChange>> {
  if (!context.principal.permissions.includes(RECORD_EMPLOYEE_PROFILE_STATUS_CHANGE_PERMISSION)) {
    return err({ code: 'forbidden' });
  }

  const { decisionDate, effectiveDate } = input;
  if (decisionDate !== undefined) {
    const entryDate = context.now.toISOString().slice(0, 10);
    if (!isDateOnly(decisionDate) || decisionDate > entryDate || effectiveDate >= entryDate) {
      return err({ code: 'invalid_input' });
    }
  }

  const currentStatus = await repository.getStatusForUpdate(context.organizationId, input.profileId);
  if (currentStatus === undefined) return err({ code: 'not_found' });

  const transition = decideEmployeeProfileStatusChange(currentStatus, input.status, input.effectiveDate);
  if (!transition.ok) return transition;

  const change = await repository.record(context.organizationId, input.profileId, transition.value, context.now, decisionDate);
  if (!change) return err({ code: 'not_found' });
  return ok(change);
}

export async function listEmployeeProfileStatusHistory(
  context: ExecutionContext,
  profileId: string,
  repository: EmployeeProfileStatusChangeRepository,
): Promise<Result<readonly EmployeeProfileStatusChange[]>> {
  if (!context.principal.permissions.includes(READ_EMPLOYEE_PROFILE_STATUS_HISTORY_PERMISSION)) {
    return err({ code: 'forbidden' });
  }
  return ok(await repository.listHistory(context.organizationId, profileId));
}
