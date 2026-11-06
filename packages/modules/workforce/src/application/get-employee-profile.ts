import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { EmployeeProfile } from '../index.js';

export const READ_EMPLOYEE_PROFILE_PERMISSION = 'workforce.employee_profile.read';

export interface EmployeeProfileReader {
  get(
    organizationId: ExecutionContext['organizationId'],
    profileId: string,
    asOf: Date,
  ): Promise<EmployeeProfile | undefined>;
}

export async function getEmployeeProfile(
  context: ExecutionContext,
  profileId: string,
  reader: EmployeeProfileReader,
): Promise<Result<EmployeeProfile>> {
  if (!context.principal.permissions.includes(READ_EMPLOYEE_PROFILE_PERMISSION)) {
    return err({ code: 'forbidden' });
  }
  const profile = await reader.get(context.organizationId, profileId, context.now);
  if (!profile) return err({ code: 'not_found' });
  return ok(profile);
}
