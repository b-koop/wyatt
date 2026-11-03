import { err, ok, type ExecutionContext, type OrganizationId, type PrincipalId, type Result } from '@wyatt/kernel';
import type { EmployeeProfile } from '../index.js';
import { CORRECT_EMPLOYEE_PROFILE_PERMISSION } from './employee-correction.ts';
import type { EmployeeOwnProfileReader } from './get-own-employee-profile.js';

export type EmployeeProfileCorrectionField =
  | 'role'
  | 'workLocation'
  | 'engagementCategory'
  | 'occupation'
  | 'jobTitle';

export interface SubmitEmployeeProfileCorrectionRequestInput {
  readonly field: EmployeeProfileCorrectionField;
  readonly proposedValue: string;
}

export interface EmployeeProfileCorrectionRequestRecord {
  readonly id: string;
  readonly organizationId: string;
  readonly profileId: string;
  readonly employeePrincipalId: string;
  readonly field: EmployeeProfileCorrectionField;
  readonly proposedValue: string;
  readonly status: 'pending';
  readonly submittedAt: Date;
}

export interface EmployeeProfileCorrectionRequestSubmission {
  readonly requestId: string;
  readonly field: EmployeeProfileCorrectionField;
  readonly proposedValue: string;
  readonly status: 'pending';
}

export interface EmployeeProfileCorrectionRequestReview {
  readonly requestId: string;
  readonly profileId: string;
  readonly field: EmployeeProfileCorrectionField;
  readonly proposedValue: string;
  readonly status: 'pending';
  readonly submittedAt: Date;
}

export interface EmployeeProfileCorrectionRequestRepository {
  submitRequest(
    organizationId: OrganizationId,
    profile: EmployeeProfile,
    employeePrincipalId: PrincipalId,
    input: SubmitEmployeeProfileCorrectionRequestInput,
    submittedAt: Date,
  ): Promise<EmployeeProfileCorrectionRequestRecord>;
  listPendingRequests(
    organizationId: OrganizationId,
    profileId: string,
  ): Promise<readonly EmployeeProfileCorrectionRequestReview[]>;
}

export async function submitEmployeeProfileCorrectionRequest(
  context: ExecutionContext,
  input: SubmitEmployeeProfileCorrectionRequestInput,
  reader: EmployeeOwnProfileReader,
  repository: EmployeeProfileCorrectionRequestRepository,
): Promise<Result<EmployeeProfileCorrectionRequestSubmission>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });

  const profile = await reader.getOwn(context.organizationId, context.principal.id, context.now);
  if (!profile) return err({ code: 'not_found' });

  const request = await repository.submitRequest(
    context.organizationId,
    profile,
    context.principal.id,
    input,
    context.now,
  );
  return ok({
    requestId: request.id,
    field: request.field,
    proposedValue: request.proposedValue,
    status: request.status,
  });
}

export async function listPendingEmployeeProfileCorrectionRequests(
  context: ExecutionContext,
  profileId: string,
  repository: EmployeeProfileCorrectionRequestRepository,
): Promise<Result<readonly EmployeeProfileCorrectionRequestReview[]>> {
  if (!context.principal.permissions.includes(CORRECT_EMPLOYEE_PROFILE_PERMISSION)) {
    return err({ code: 'forbidden' });
  }
  return ok(await repository.listPendingRequests(context.organizationId, profileId));
}
