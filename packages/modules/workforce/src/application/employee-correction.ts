import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type {
  CorrectEmployeeProfileInput,
  EmployeeProfile,
  EmployeeProfileCorrectionRecord,
} from '../index.js';

export const CORRECT_EMPLOYEE_PROFILE_PERMISSION = 'workforce.employee_profile.correct';
export const READ_EMPLOYEE_PROFILE_CORRECTION_HISTORY_PERMISSION = 'workforce.employee_profile.correction_history.read';

export interface EmployeeCorrectionRepository {
  correct(
    organizationId: ExecutionContext['organizationId'],
    input: CorrectEmployeeProfileInput,
  ): Promise<EmployeeProfile | undefined>;
  listCorrectionHistory(
    organizationId: ExecutionContext['organizationId'],
    profileId: string,
  ): Promise<readonly EmployeeProfileCorrectionRecord[]>;
}

export async function correctEmployeeProfile(
  context: ExecutionContext,
  input: CorrectEmployeeProfileInput,
  repository: EmployeeCorrectionRepository,
): Promise<Result<EmployeeProfile>> {
  if (!context.principal.permissions.includes(CORRECT_EMPLOYEE_PROFILE_PERMISSION)) {
    return err({ code: 'forbidden' });
  }
  const profile = await repository.correct(context.organizationId, input);
  if (!profile) return err({ code: 'not_found' });
  return ok(profile);
}

export async function listEmployeeProfileCorrectionHistory(
  context: ExecutionContext,
  profileId: string,
  repository: EmployeeCorrectionRepository,
): Promise<Result<readonly EmployeeProfileCorrectionRecord[]>> {
  if (!context.principal.permissions.includes(READ_EMPLOYEE_PROFILE_CORRECTION_HISTORY_PERMISSION)) {
    return err({ code: 'forbidden' });
  }
  return ok(await repository.listCorrectionHistory(context.organizationId, profileId));
}
