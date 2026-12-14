import { err, ok, type ExecutionContext } from '@wyatt/kernel';

export type RecordApprovedMoverAccessChangeInput = {
  workerPrincipalId: string;
  approvalReference: string;
  workPurpose?: string;
  authorizedEntitlements: readonly string[];
};
export type MoverAccessReconciliation = {
  newlyAuthorized: readonly string[];
  retained: readonly string[];
  requestedAccess?: { workPurpose: string; entitlements: readonly string[] };
  pendingRemoval: readonly { entitlement: string; responsiblePrincipalId: string }[];
};

export type CurrentRoleAccessDecision = { removed: readonly string[] };

export type RequestOwnMoverAccessInput = { changeId: string; entitlement: string };

export interface MoverAccessRepository {
  requestOwnMoverAccess(context: ExecutionContext, input: RequestOwnMoverAccessInput): Promise<boolean>;
  recordCurrentRoleDecision(context: ExecutionContext, id: string): Promise<CurrentRoleAccessDecision | undefined>;
  recordMoverChange(context: ExecutionContext, input: RecordApprovedMoverAccessChangeInput): Promise<string | undefined>;
  reconcileMoverChange(context: ExecutionContext, id: string): Promise<MoverAccessReconciliation | undefined>;
}

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
function readText(value: unknown) {
  return typeof value === 'string' && value.length <= 200 && !value.includes('\0') ? value.trim() || undefined : undefined;
}

export async function recordApprovedMoverAccessChange(context: ExecutionContext, input: unknown, repository: MoverAccessRepository) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('access.mover_change.record_approval')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { workerPrincipalId, approvalReference: reference, authorizedEntitlements, workPurpose: purpose } = input as Record<string, unknown>;
  const approvalReference = readText(reference);
  const workPurpose = readText(purpose);
  if (purpose !== undefined && !workPurpose) return err({ code: 'invalid_input' });
  if (typeof workerPrincipalId !== 'string' || !uuid.test(workerPrincipalId) || !approvalReference ||
    !Array.isArray(authorizedEntitlements) || authorizedEntitlements.length > 200) return err({ code: 'invalid_input' });
  const entitlements = new Set<string>();
  for (const value of authorizedEntitlements) {
    const entitlement = readText(value);
    if (!entitlement) return err({ code: 'invalid_input' });
    entitlements.add(entitlement);
  }
  const id = await repository.recordMoverChange(context, {
    workerPrincipalId: workerPrincipalId.toLowerCase(), approvalReference, workPurpose, authorizedEntitlements: [...entitlements].sort(),
  });
  return id ? ok(id) : err({ code: 'conflict' });
}

export async function reconcileMoverAccess(context: ExecutionContext, input: unknown, repository: MoverAccessRepository) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('access.mover_change.reconcile')) {
    return err({ code: 'forbidden' });
  }
  const id = input && typeof input === 'object' && 'changeId' in input ? input.changeId : undefined;
  if (typeof id !== 'string' || !uuid.test(id)) return err({ code: 'invalid_input' });
  const review = await repository.reconcileMoverChange(context, id);
  return review ? ok(review) : err({ code: 'not_found' });
}

export async function recordCurrentRoleAccessDecision(context: ExecutionContext, input: unknown, repository: MoverAccessRepository) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('access.current_role.review_decide')) {
    return err({ code: 'forbidden' });
  }
  const id = input && typeof input === 'object' && 'changeId' in input ? input.changeId : undefined;
  if (typeof id !== 'string' || !uuid.test(id)) return err({ code: 'invalid_input' });
  const decision = await repository.recordCurrentRoleDecision(context, id);
  return decision ? ok(decision) : err({ code: 'conflict' });
}

export async function requestOwnMoverAccess(context: ExecutionContext, input: unknown, repository: MoverAccessRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { changeId, entitlement: item } = input as Record<string, unknown>;
  const entitlement = readText(item);
  if (typeof changeId !== 'string' || !uuid.test(changeId) || !entitlement) return err({ code: 'invalid_input' });
  return await repository.requestOwnMoverAccess(context, { changeId, entitlement })
    ? ok(true as const) : err({ code: 'not_found' });
}
