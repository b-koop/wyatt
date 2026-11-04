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

export type EmployeeProfileCorrectionOutcome = 'corrected' | 'declined';

export interface DecideEmployeeProfileCorrectionRequestInput {
  readonly requestId: string;
  readonly outcome: EmployeeProfileCorrectionOutcome;
  readonly reason: string;
}

export interface EmployeeProfileCorrectionDecision {
  readonly requestId: string;
  readonly profileId: string;
  readonly field: EmployeeProfileCorrectionField;
  readonly proposedValue: string;
  readonly outcome: EmployeeProfileCorrectionOutcome;
  readonly reason: string;
  readonly decidedAt: Date;
}

export interface EmployeeProfileCorrectionRequestOutcome {
  readonly field: EmployeeProfileCorrectionField;
  readonly proposedValue: string;
  readonly status: 'pending' | EmployeeProfileCorrectionOutcome;
  readonly reason: string | null;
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

export interface EmployeeProfileCorrectionDecisionRepository extends EmployeeProfileCorrectionRequestRepository {
  decideRequest(
    organizationId: OrganizationId,
    input: DecideEmployeeProfileCorrectionRequestInput,
    decidedByPrincipalId: PrincipalId,
    decidedAt: Date,
  ): Promise<EmployeeProfileCorrectionDecision | undefined>;
  getOwnRequestOutcome(
    organizationId: OrganizationId,
    profileId: string,
    employeePrincipalId: PrincipalId,
    requestId: string,
  ): Promise<EmployeeProfileCorrectionRequestOutcome | undefined>;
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

export async function decideEmployeeProfileCorrectionRequest(
  context: ExecutionContext,
  input: DecideEmployeeProfileCorrectionRequestInput,
  repository: EmployeeProfileCorrectionDecisionRepository,
): Promise<Result<EmployeeProfileCorrectionDecision>> {
  if (context.principal.kind !== 'user'
    || !context.principal.permissions.includes(CORRECT_EMPLOYEE_PROFILE_PERMISSION)) {
    return err({ code: 'forbidden' });
  }
  if (!input.requestId || !input.reason.trim()) return err({ code: 'invalid_input' });

  const decision = await repository.decideRequest(
    context.organizationId,
    input,
    context.principal.id,
    context.now,
  );
  if (!decision) return err({ code: 'not_found' });
  return ok(decision);
}

export async function getOwnEmployeeProfileCorrectionRequest(
  context: ExecutionContext,
  requestId: string,
  reader: EmployeeOwnProfileReader,
  repository: EmployeeProfileCorrectionDecisionRepository,
): Promise<Result<EmployeeProfileCorrectionRequestOutcome>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const profile = await reader.getOwn(context.organizationId, context.principal.id, context.now);
  if (!profile) return err({ code: 'not_found' });
  const request = await repository.getOwnRequestOutcome(
    context.organizationId,
    profile.id,
    context.principal.id,
    requestId,
  );
  if (!request) return err({ code: 'not_found' });
  return ok(request);
}
