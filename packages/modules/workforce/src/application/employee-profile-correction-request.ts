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

export const APPLY_WORKFLOW_PROFILE_CORRECTION_PERMISSION = 'workforce.employee_profile.correction.workflow_decision';
const WORKFLOW_PROFILE_CORRECTION_ACTION = 'workforce.employee_profile.correction';

export interface DecideEmployeeProfileCorrectionRequestInput {
  readonly requestId: string;
  readonly outcome: EmployeeProfileCorrectionOutcome;
  readonly reason: string;
}

export interface ApplyWorkflowEmployeeProfileCorrectionDecisionInput {
  readonly action: string;
  readonly subjectId: string;
  readonly decision: 'approved' | 'rejected';
  readonly reasons: readonly string[];
}

export interface EmployeeProfileCorrectionDecision {
  readonly requestId: string;
  readonly profileId: string;
  readonly field: EmployeeProfileCorrectionField;
  readonly proposedValue: string;
  readonly outcome: EmployeeProfileCorrectionOutcome;
  readonly reasons: readonly string[];
  readonly decidedAt: Date;
}

export interface EmployeeProfileCorrectionRequestOutcome {
  readonly field: EmployeeProfileCorrectionField;
  readonly proposedValue: string;
  readonly status: 'pending' | EmployeeProfileCorrectionOutcome;
  readonly reasons: readonly string[];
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
  decideWorkflowRequest(
    organizationId: OrganizationId,
    requestId: string,
    outcome: EmployeeProfileCorrectionOutcome,
    reasons: readonly string[],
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
  workflowApprovalRequest?: (input: { readonly action: string; readonly subjectId: string }) => Promise<void>,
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
  if (workflowApprovalRequest) {
    await workflowApprovalRequest({
      action: WORKFLOW_PROFILE_CORRECTION_ACTION,
      subjectId: request.id,
    });
  }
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
export async function applyWorkflowEmployeeProfileCorrectionDecision(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeProfileCorrectionDecisionRepository,
): Promise<Result<EmployeeProfileCorrectionDecision>> {
  if (context.principal.kind !== 'client'
    || !context.principal.permissions.includes(APPLY_WORKFLOW_PROFILE_CORRECTION_PERMISSION)) {
    return err({ code: 'forbidden' });
  }
  if (!isWorkflowDecisionInput(input)) return err({ code: 'invalid_input' });

  const outcome = input.decision === 'approved' ? 'corrected' : 'declined';
  const decision = await repository.decideWorkflowRequest(
    context.organizationId,
    input.subjectId,
    outcome,
    input.reasons,
    context.principal.id,
    context.now,
  );
  return decision ? ok(decision) : err({ code: 'not_found' });
}

function isWorkflowDecisionInput(value: unknown): value is ApplyWorkflowEmployeeProfileCorrectionDecisionInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const input = value as Record<string, unknown>;
  return Object.keys(input).length === 4
    && input.action === WORKFLOW_PROFILE_CORRECTION_ACTION
    && typeof input.subjectId === 'string'
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(input.subjectId)
    && (input.decision === 'approved' || input.decision === 'rejected')
    && Array.isArray(input.reasons)
    && input.reasons.length > 0
    && input.reasons.every((reason) => typeof reason === 'string' && reason.trim().length > 0);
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
