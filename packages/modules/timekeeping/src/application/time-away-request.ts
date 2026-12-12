import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { DecideTimeAwayRequestInput, SubmitTimeAwayRequestInput, TimeAwayRequest } from '../contracts.js';
import { isCalendarDate } from './schedule-input.ts';

export interface TimeAwayRequestRepository {
  registerPolicy(context: ExecutionContext, policyReference: string): Promise<boolean>;
  submit(context: ExecutionContext, input: SubmitTimeAwayRequestInput): Promise<string | undefined>;
  decide(context: ExecutionContext, input: DecideTimeAwayRequestInput): Promise<boolean>;
  findOwn(context: ExecutionContext, id: string): Promise<TimeAwayRequest | undefined>;
  listOwn(context: ExecutionContext): Promise<readonly TimeAwayRequest[]>;
  listPolicyReferences(context: ExecutionContext): Promise<readonly string[]>;
}

function isReference(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && !/[\u0000-\u001f\u007f]/.test(value);
}

export async function registerTimeAwayPolicy(
  context: ExecutionContext,
  input: unknown,
  repository: TimeAwayRequestRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('timekeeping.time_away.policy.register')) {
    return err({ code: 'forbidden' });
  }
  const reference = input && typeof input === 'object' && 'policyReference' in input ? input.policyReference : undefined;
  if (!isReference(reference)) return err({ code: 'invalid_input' });
  const recorded = await repository.registerPolicy(context, reference.trim());
  return recorded ? ok(true) : err({ code: 'conflict' });
}

export async function submitTimeAwayRequest(
  context: ExecutionContext,
  input: unknown,
  repository: TimeAwayRequestRepository,
): Promise<Result<string>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('timekeeping.time_away.submit.own')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { requestReference, policyReference, startDate, endDate } = input as Record<string, unknown>;
  if (!isReference(requestReference) || !isReference(policyReference) ||
      typeof startDate !== 'string' || !isCalendarDate(startDate) ||
      typeof endDate !== 'string' || !isCalendarDate(endDate) || startDate > endDate) {
    return err({ code: 'invalid_input' });
  }
  const id = await repository.submit(context, {
    requestReference: requestReference.trim(), policyReference: policyReference.trim(), startDate, endDate,
  });
  return id ? ok(id) : err({ code: 'conflict' });
}

function isRequestId(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
}

export async function decideTimeAwayRequest(
  context: ExecutionContext,
  input: unknown,
  repository: TimeAwayRequestRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('timekeeping.time_away.decide')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { requestId, decision, reason } = input as Record<string, unknown>;
  if (!isRequestId(requestId) || (decision !== 'approved' && decision !== 'declined') ||
      (reason !== undefined && !isReference(reason))) return err({ code: 'invalid_input' });
  const recorded = await repository.decide(context, { requestId, decision, reason: reason?.trim() });
  return recorded ? ok(true) : err({ code: 'conflict' });
}

export async function getOwnTimeAwayRequest(
  context: ExecutionContext,
  input: unknown,
  repository: TimeAwayRequestRepository,
): Promise<Result<TimeAwayRequest>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('timekeeping.time_away.read.own')) {
    return err({ code: 'forbidden' });
  }
  const id = input && typeof input === 'object' && 'requestId' in input ? input.requestId : undefined;
  if (!isRequestId(id)) return err({ code: 'invalid_input' });
  const request = await repository.findOwn(context, id);
  return request ? ok(request) : err({ code: 'not_found' });
}

export async function listOwnTimeAwayRequests(
  context: ExecutionContext,
  repository: Pick<TimeAwayRequestRepository, 'listOwn'>,
): Promise<Result<readonly TimeAwayRequest[]>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('timekeeping.time_away.read.own')) {
    return err({ code: 'forbidden' });
  }
  return ok(await repository.listOwn(context));
}

export async function listTimeAwayPolicyReferences(
  context: ExecutionContext,
  repository: Pick<TimeAwayRequestRepository, 'listPolicyReferences'>,
): Promise<Result<readonly string[]>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('timekeeping.time_away.submit.own')) {
    return err({ code: 'forbidden' });
  }
  return ok(await repository.listPolicyReferences(context));
}
