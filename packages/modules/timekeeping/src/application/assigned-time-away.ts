import { err, ok, type ExecutionContext, type PrincipalId, type Result } from '@wyatt/kernel';
import type { TimeAwayRequest } from '../contracts.js';

export interface AssignTimeAwayRequestDecisionInput {
  readonly requestId: string;
  readonly approverPrincipalId: PrincipalId;
}

export interface AssignedTimeAwayRequest extends TimeAwayRequest {
  readonly employeePrincipalId: PrincipalId;
}

export interface AssignedTimeAwayRepository {
  assign(context: ExecutionContext, input: AssignTimeAwayRequestDecisionInput): Promise<boolean>;
  listPending(context: ExecutionContext): Promise<readonly AssignedTimeAwayRequest[]>;
  decide(context: ExecutionContext, input: { requestId: string; decision: 'approved' | 'declined'; reason?: string }): Promise<boolean>;
}

function isRequestId(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
}

function isSafeText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && !/[\u0000-\u001f\u007f]/.test(value);
}

export async function assignTimeAwayRequestDecision(
  context: ExecutionContext, input: unknown, repository: Pick<AssignedTimeAwayRepository, 'assign'>,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('timekeeping.time_away.assignment.create')) return err({ code: 'forbidden' });
  if (!input || typeof input !== 'object' || Array.isArray(input)) return err({ code: 'invalid_input' });
  const { requestId, approverPrincipalId } = input as Record<string, unknown>;
  if (!isRequestId(requestId) || !isSafeText(approverPrincipalId)) return err({ code: 'invalid_input' });
  if (approverPrincipalId === context.principal.id) return err({ code: 'invalid_input' });
  return await repository.assign(context, { requestId, approverPrincipalId: approverPrincipalId.trim() as PrincipalId })
    ? ok(true) : err({ code: 'conflict' });
}

export async function listAssignedPendingTimeAwayRequests(
  context: ExecutionContext, repository: Pick<AssignedTimeAwayRepository, 'listPending'>,
): Promise<Result<readonly AssignedTimeAwayRequest[]>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('timekeeping.time_away.assigned.decide')) return err({ code: 'forbidden' });
  return ok(await repository.listPending(context));
}

export async function decideAssignedTimeAwayRequest(
  context: ExecutionContext, input: unknown, repository: Pick<AssignedTimeAwayRepository, 'decide'>,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('timekeeping.time_away.assigned.decide')) return err({ code: 'forbidden' });
  if (!input || typeof input !== 'object' || Array.isArray(input)) return err({ code: 'invalid_input' });
  const { requestId, decision, reason } = input as Record<string, unknown>;
  if (!isRequestId(requestId) || (decision !== 'approved' && decision !== 'declined') || (reason !== undefined && !isSafeText(reason))) return err({ code: 'invalid_input' });
  return await repository.decide(context, { requestId, decision, ...(reason === undefined ? {} : { reason: reason.trim() }) })
    ? ok(true) : err({ code: 'conflict' });
}
