import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type {
  UpdateEmployeeProfileAssignmentInput,
  EmployeeProfile,
  EmployeeProfileAssignmentHistory,
} from '../index.js';

export const UPDATE_EMPLOYEE_PROFILE_ASSIGNMENT_PERMISSION = 'workforce.employee_profile.assignment.update';
export const READ_EMPLOYEE_ASSIGNMENT_HISTORY_PERMISSION = 'workforce.employee_profile.assignment_history.read';

export interface EmployeeAssignmentRepository {
  update(
    organizationId: ExecutionContext['organizationId'],
    input: UpdateEmployeeProfileAssignmentInput,
  ): Promise<EmployeeProfile | undefined>;
  listAssignmentHistory(
    organizationId: ExecutionContext['organizationId'],
    profileId: string,
  ): Promise<readonly EmployeeProfileAssignmentHistory[]>;
}

export async function updateEmployeeProfileAssignment(
  context: ExecutionContext,
  input: UpdateEmployeeProfileAssignmentInput,
  repository: EmployeeAssignmentRepository,
): Promise<Result<EmployeeProfile>> {
  if (!context.principal.permissions.includes(UPDATE_EMPLOYEE_PROFILE_ASSIGNMENT_PERMISSION)) {
    return err({ code: 'forbidden' });
  }
  const profile = await repository.update(context.organizationId, input);
  if (!profile) return err({ code: 'not_found' });
  return ok(profile);
}

export async function listEmployeeProfileAssignmentHistory(
  context: ExecutionContext,
  profileId: string,
  repository: EmployeeAssignmentRepository,
): Promise<Result<readonly EmployeeProfileAssignmentHistory[]>> {
  if (!context.principal.permissions.includes(READ_EMPLOYEE_ASSIGNMENT_HISTORY_PERMISSION)) {
    return err({ code: 'forbidden' });
  }
  return ok(await repository.listAssignmentHistory(context.organizationId, profileId));
}
