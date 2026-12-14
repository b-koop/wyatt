import { randomUUID } from 'node:crypto';
import { err, ok, type ExecutionContext, type PrincipalId, type Result } from '@wyatt/kernel';
import type { ApprovalRequestSummary, RequestDecidedEvent } from '../contracts.ts';
import type { ApprovalRule } from '../contracts.ts';
import { resolveApprovalRule, type ApprovalVote } from './approval-policy.ts';
export const DECIDE_APPROVAL_PERMISSION = 'workflow.approval.decide';
export const REQUEST_APPROVAL_PERMISSION = 'workflow.approval.request';

export interface PolicyApprovalAssignment {
  readonly requestId: string;
  readonly action: string;
  readonly subjectId: string;
  readonly approverPrincipalId: PrincipalId;
  readonly decision: 'approved' | 'rejected' | null;
  readonly requestDecision: 'approved' | 'rejected' | null;
  readonly reasons: readonly string[];
  readonly requestedAt: Date;
  readonly decidedAt: Date | null;
  readonly reason: string | null;
  readonly actionable: boolean;
  readonly groupId: string;
  readonly mode: 'allOf' | 'oneOf';
}

export interface PolicyApprovalRequestRepository {
  createForPolicy(organizationId: ExecutionContext['organizationId'], action: string, subjectId: string, requesterId: string, requestedAt: Date): Promise<readonly PolicyApprovalAssignment[] | undefined>;
  listForSubject(organizationId: ExecutionContext['organizationId'], action: string, subjectId: string): Promise<readonly PolicyApprovalAssignment[]>;
  decide(organizationId: ExecutionContext['organizationId'], requestId: string, approverId: string, decision: 'approved' | 'rejected', reason: string, decidedAt: Date): Promise<{ readonly assignments: readonly PolicyApprovalAssignment[]; readonly expression: ApprovalRule; readonly finalReasons: readonly string[]; readonly status: 'pending' | 'approved' | 'rejected' } | undefined>;
  findRequester(organizationId: ExecutionContext['organizationId'], requestId: string): Promise<string | undefined>;
}

export async function requestPolicyApproval(
  context: ExecutionContext,
  input: unknown,
  repository: PolicyApprovalRequestRepository,
  subjectManagedActions: readonly string[] = [],
): Promise<Result<readonly PolicyApprovalAssignment[]>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes(REQUEST_APPROVAL_PERMISSION)) return err({ code: 'forbidden' });
  if (isRequestInput(input) && subjectManagedActions.includes(input.action)) return err({ code: 'forbidden' });
  return createPolicyApprovalRequest(context, input, repository);
}

export async function createPolicyApprovalRequest(context: ExecutionContext, input: unknown, repository: PolicyApprovalRequestRepository): Promise<Result<readonly PolicyApprovalAssignment[]>> {
  if (context.principal.kind !== 'user' || !isRequestInput(input)) return err({ code: 'invalid_input' });
  const requests = await repository.createForPolicy(context.organizationId, input.action, input.subjectId, context.principal.id, context.now);
  return ok(requests ?? []);
}

export async function decidePolicyApprovalRequest(
  context: ExecutionContext,
  input: unknown,
  repository: PolicyApprovalRequestRepository,
  publish: (event: RequestDecidedEvent) => Promise<void>,
): Promise<Result<PolicyApprovalAssignment>> {
  if (!isDecisionInput(input)) return err({ code: 'invalid_input' });
  const requesterId = await repository.findRequester(context.organizationId, input.requestId);
  if (!requesterId) return err({ code: 'not_found' });
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes(DECIDE_APPROVAL_PERMISSION)
    || requesterId === context.principal.id) return err({ code: 'forbidden' });
  if (!isSafeText(input.reason)) return err({ code: 'invalid_input' });
  const result = await repository.decide(context.organizationId, input.requestId, context.principal.id, input.decision, input.reason, context.now);
  if (!result) return err({ code: 'conflict' });
  const assignment = result.assignments.find((item) => item.approverPrincipalId === context.principal.id);
  if (!assignment) return err({ code: 'forbidden' });
  if (result.status !== 'pending') {
    await publish({
      id: randomUUID(), type: 'workflow.RequestDecided', aggregateId: assignment.subjectId, occurredAt: context.now,
      payload: { action: assignment.action, subjectId: assignment.subjectId, decision: result.status, reasons: result.finalReasons },
    });
  }
  return ok(assignment);
}

export async function listApprovalRequestsForSubject(context: ExecutionContext, input: unknown, repository: PolicyApprovalRequestRepository): Promise<Result<readonly ApprovalRequestSummary[]>> {
  if (context.principal.kind !== 'user' || !isRequestInput(input)) return err({ code: 'invalid_input' });
  const assignments = await repository.listForSubject(context.organizationId, input.action, input.subjectId);
  if (assignments.length === 0) return ok([]);
  const requester = await repository.findRequester(context.organizationId, assignments[0]?.requestId ?? '');
  if (requester !== context.principal.id && !context.principal.permissions.includes(DECIDE_APPROVAL_PERMISSION)) return err({ code: 'forbidden' });
  return ok(assignments.map((assignment) => ({
    id: assignment.requestId,
    action: assignment.action,
    subjectId: assignment.subjectId,
    ...(context.principal.permissions.includes(DECIDE_APPROVAL_PERMISSION)
      ? { approverPrincipalId: assignment.approverPrincipalId }
      : {}),
    decision: assignment.decision,
    requestDecision: assignment.requestDecision,
    reasons: assignment.reasons,
    actionable: assignment.actionable,
    requestedAt: assignment.requestedAt,
    decidedAt: assignment.decidedAt,
  })));
}

function isRequestInput(value: unknown): value is { readonly action: string; readonly subjectId: string } {
  return isObject(value) && Object.keys(value).length === 2 && typeof value.action === 'string'
    && /^[a-z][a-z0-9]*(\.[a-z][a-z0-9_-]*)+$/.test(value.action) && isUuid(value.subjectId);
}
function isDecisionInput(value: unknown): value is { readonly requestId: string; readonly decision: 'approved' | 'rejected'; readonly reason: string } {
  return isObject(value) && Object.keys(value).length === 3 && isUuid(value.requestId)
    && (value.decision === 'approved' || value.decision === 'rejected') && typeof value.reason === 'string';
}
function isObject(value: unknown): value is Record<string, unknown> { return typeof value === 'object' && value !== null && !Array.isArray(value); }
function isUuid(value: unknown): value is string { return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value); }
function isSafeText(value: string): boolean { return value.trim().length > 0 && !/[\u0000-\u001f\u007f]/.test(value); }
