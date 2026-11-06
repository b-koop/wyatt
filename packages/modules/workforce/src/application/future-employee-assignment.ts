import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { FutureEmployeeAssignment, ScheduleFutureEmployeeAssignmentInput } from '../index.js';

export const SCHEDULE_FUTURE_EMPLOYEE_ASSIGNMENT_PERMISSION = 'workforce.employee_profile.future_assignment.schedule';
export const READ_FUTURE_EMPLOYEE_ASSIGNMENTS_PERMISSION = 'workforce.employee_profile.future_assignment.read';

export interface FutureEmployeeAssignmentRepository {
  schedule(
    organizationId: ExecutionContext['organizationId'],
    input: ScheduleFutureEmployeeAssignmentInput,
  ): Promise<FutureEmployeeAssignment | undefined>;
  list(
    organizationId: ExecutionContext['organizationId'],
    profileId: string,
  ): Promise<readonly FutureEmployeeAssignment[]>;
}

export async function scheduleFutureEmployeeAssignment(
  context: ExecutionContext,
  input: ScheduleFutureEmployeeAssignmentInput,
  repository: FutureEmployeeAssignmentRepository,
): Promise<Result<FutureEmployeeAssignment>> {
  if (!context.principal.permissions.includes(SCHEDULE_FUTURE_EMPLOYEE_ASSIGNMENT_PERMISSION)) {
    return err({ code: 'forbidden' });
  }
  const assignment = await repository.schedule(context.organizationId, input);
  if (!assignment) return err({ code: 'not_found' });
  return ok(assignment);
}

export async function listFutureEmployeeAssignments(
  context: ExecutionContext,
  profileId: string,
  repository: FutureEmployeeAssignmentRepository,
): Promise<Result<readonly FutureEmployeeAssignment[]>> {
  if (!context.principal.permissions.includes(READ_FUTURE_EMPLOYEE_ASSIGNMENTS_PERMISSION)) {
    return err({ code: 'forbidden' });
  }
  return ok(await repository.list(context.organizationId, profileId));
}
