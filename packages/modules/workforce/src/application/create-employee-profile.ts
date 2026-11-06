import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { CreateEmployeeProfileInput, EmployeeProfile } from '../index.js';

export const CREATE_EMPLOYEE_PROFILE_PERMISSION = 'workforce.employee_profile.create';

export interface EmployeeProfileRepository {
  create(organizationId: ExecutionContext['organizationId'], input: CreateEmployeeProfileInput): Promise<EmployeeProfile>;
  findByPersonId(
    organizationId: ExecutionContext['organizationId'],
    personId: string,
  ): Promise<boolean>;
}

export async function createEmployeeProfile(
  context: ExecutionContext,
  input: CreateEmployeeProfileInput,
  repository: EmployeeProfileRepository,
): Promise<Result<EmployeeProfile>> {
  if (!context.principal.permissions.includes(CREATE_EMPLOYEE_PROFILE_PERMISSION)) {
    return err({ code: 'forbidden' });
  }
  const possibleMatch = await repository.findByPersonId(context.organizationId, input.personId);
  if (possibleMatch) return err({ code: 'conflict', details: { possibleMatch: true } });
  return ok(await repository.create(context.organizationId, input));
}
