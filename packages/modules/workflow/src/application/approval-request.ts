import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { ApprovalRequest, DecideApprovalRequestInput, RequestApprovalInput } from '../contracts.ts';

export const DECIDE_APPROVAL_PERMISSION = 'workflow.approval.decide';
export const REQUEST_APPROVAL_PERMISSION = 'workflow.approval.request';

export interface ApprovalRequestRepository {
  createForRequirements(organizationId: ExecutionContext['organizationId'], input: RequestApprovalInput, requesterPrincipalId: ExecutionContext['principal']['id'], createdAt: Date): Promise<readonly ApprovalRequest[]>;
  find(organizationId: ExecutionContext['organizationId'], requestId: string): Promise<ApprovalRequest | undefined>;
  decide(organizationId: ExecutionContext['organizationId'], requestId: string, decision: 'approved' | 'rejected', decidedAt: Date): Promise<ApprovalRequest | undefined>;
}

export async function requestApproval(context: ExecutionContext, input: unknown, repository: ApprovalRequestRepository): Promise<Result<readonly ApprovalRequest[]>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes(REQUEST_APPROVAL_PERMISSION)) return err({ code: 'forbidden' });
  if (!isGateInput(input)) return err({ code: 'invalid_input' });
  return ok(await repository.createForRequirements(context.organizationId, input, context.principal.id, context.now));
}
export async function decideApprovalRequest(context: ExecutionContext, input: unknown, repository: ApprovalRequestRepository): Promise<Result<ApprovalRequest>> {
  if (!isDecideInput(input)) return err({ code: 'invalid_input' });
  const request = await repository.find(context.organizationId, input.requestId);
  if (!request) return err({ code: 'not_found' });
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes(DECIDE_APPROVAL_PERMISSION)
    || context.principal.id !== request.approverPrincipalId || context.principal.id === request.requestedByPrincipalId) {
    return err({ code: 'forbidden' });
  }
  if (request.decision !== null) return err({ code: 'conflict' });
  const decided = await repository.decide(context.organizationId, input.requestId, input.decision, context.now);
  return decided ? ok(decided) : err({ code: 'conflict' });
}

function isGateInput(value: unknown): value is RequestApprovalInput {
  return isObject(value) && Object.keys(value).length === 2 && typeof value.action === 'string'
    && /^[a-z][a-z0-9]*(\.[a-z][a-z0-9_-]*)+$/.test(value.action) && isUuid(value.subjectId);
}
function isDecideInput(value: unknown): value is DecideApprovalRequestInput {
  return isObject(value) && Object.keys(value).length === 2 && isUuid(value.requestId)
    && (value.decision === 'approved' || value.decision === 'rejected');
}
function isObject(value: unknown): value is Record<string, unknown> { return typeof value === 'object' && value !== null && !Array.isArray(value); }
function isUuid(value: unknown): value is string { return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value); }
