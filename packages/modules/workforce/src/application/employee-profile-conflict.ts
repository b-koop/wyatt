import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { EmployeeProfileConflict, SubmitEmployeeProfileConflictInput } from '../index.js';

export const SUBMIT_EMPLOYEE_PROFILE_CONFLICT_PERMISSION = 'workforce.employee_profile.conflict.submit';
export const READ_EMPLOYEE_PROFILE_CONFLICT_PERMISSION = 'workforce.employee_profile.conflict.read';

export interface EmployeeProfileConflictRepository {
  submit(
    organizationId: ExecutionContext['organizationId'],
    input: SubmitEmployeeProfileConflictInput,
  ): Promise<EmployeeProfileConflict | undefined>;
  getConflict(
    organizationId: ExecutionContext['organizationId'],
    conflictId: string,
  ): Promise<EmployeeProfileConflict | undefined>;
}

export async function submitEmployeeProfileConflict(
  context: ExecutionContext,
  input: SubmitEmployeeProfileConflictInput,
  repository: EmployeeProfileConflictRepository,
): Promise<Result<EmployeeProfileConflict>> {
  if (!context.principal.permissions.includes(SUBMIT_EMPLOYEE_PROFILE_CONFLICT_PERMISSION)) {
    return err({ code: 'forbidden' });
  }
  const conflict = await repository.submit(context.organizationId, input);
  if (!conflict) return err({ code: 'not_found' });
  return ok(conflict);
}

export async function getEmployeeProfileConflict(
  context: ExecutionContext,
  conflictId: string,
  repository: EmployeeProfileConflictRepository,
): Promise<Result<EmployeeProfileConflict>> {
  if (!context.principal.permissions.includes(READ_EMPLOYEE_PROFILE_CONFLICT_PERMISSION)) {
    return err({ code: 'forbidden' });
  }
  const conflict = await repository.getConflict(context.organizationId, conflictId);
  if (!conflict) return err({ code: 'not_found' });
  return ok(conflict);
}
