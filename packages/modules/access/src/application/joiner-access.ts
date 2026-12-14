import { err, ok, type ExecutionContext } from '@wyatt/kernel';

export type AuthorizeJoinerStartInput = {
  joinerPrincipalId: string;
  startsAt: Date;
  assignedRole?: { name: string; access: readonly { entitlement: string; workPurpose: string }[] };
};
export type RequestJoinerAccessInput = { joinerPrincipalId: string; entitlement: string };
export type JoinerAccessStatus = 'pending_approval' | 'approved' | 'provisioned' | 'start_not_reached' | 'denied' | 'revoked';
export type JoinerAccessRequest = {
  requestId: string;
  entitlement: string;
  status: JoinerAccessStatus;
  recoveryOwnerPrincipalId?: string;
  denialReason?: string;
  workPurpose?: string;
};
export type ReviewJoinerProvisioningFailureInput = { requestId: string } & (
  | { action: 'review' }
  | { action: 'deny'; reason: string }
);

export interface JoinerAccessRepository {
  authorizeStart(context: ExecutionContext, input: AuthorizeJoinerStartInput): Promise<boolean>;
  request(context: ExecutionContext, input: RequestJoinerAccessInput, requireAssignedRole?: boolean): Promise<string | undefined>;
  approve(context: ExecutionContext, id: string): Promise<boolean>;
  provision(context: ExecutionContext, id: string): Promise<'provisioned' | 'start_not_reached' | undefined>;
  reviewFailure(context: ExecutionContext, input: ReviewJoinerProvisioningFailureInput): Promise<boolean>;
  findOwnRequest(context: ExecutionContext, id: string): Promise<JoinerAccessRequest | undefined>;
  listOwnEntitlements(context: ExecutionContext): Promise<readonly string[]>;
}

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
function hasPermission(context: ExecutionContext, permission: string) {
  return context.principal.kind === 'user' && context.principal.permissions.includes(permission);
}
function fields(input: unknown) {
  return input && typeof input === 'object' ? input as Record<string, unknown> : {};
}
function readId(value: unknown) {
  return typeof value === 'string' && uuid.test(value) ? value.toLowerCase() : undefined;
}

function readText(value: unknown, maximum: number) {
  return typeof value === 'string' && value.length <= maximum && !value.includes('\0')
    ? value.trim() || undefined : undefined;
}

function readAssignedRole(value: unknown): AuthorizeJoinerStartInput['assignedRole'] {
  const { name: rawName, access } = fields(value);
  const name = readText(rawName, 200);
  if (!name || !Array.isArray(access) || access.length > 200) return undefined;
  const items = new Map<string, string>();
  for (const item of access) {
    const data = fields(item);
    const entitlement = readText(data.entitlement, 200);
    const workPurpose = readText(data.workPurpose, 1000);
    if (!entitlement || !workPurpose || items.has(entitlement)) return undefined;
    items.set(entitlement, workPurpose);
  }
  return { name, access: [...items].map(([entitlement, workPurpose]) => ({ entitlement, workPurpose })) };
}

export async function authorizeJoinerStart(context: ExecutionContext, input: unknown, repository: JoinerAccessRepository) {
  if (!hasPermission(context, 'access.joiner_start.authorize')) return err({ code: 'forbidden' });
  const data = fields(input);
  const joinerPrincipalId = readId(data.joinerPrincipalId);
  const startsAt = data.startsAt;
  if (!joinerPrincipalId || !(startsAt instanceof Date) || !Number.isFinite(startsAt.getTime())) return err({ code: 'invalid_input' });
  const assignedRole = readAssignedRole(data.assignedRole);
  if (data.assignedRole !== undefined && !assignedRole) return err({ code: 'invalid_input' });
  return await repository.authorizeStart(context, { joinerPrincipalId, startsAt, assignedRole }) ? ok(true as const) : err({ code: 'conflict' });
}

export async function requestJoinerAccess(context: ExecutionContext, input: unknown, repository: JoinerAccessRepository) {
  if (!hasPermission(context, 'access.joiner_access.request')) return err({ code: 'forbidden' });
  const data = fields(input);
  const joinerPrincipalId = readId(data.joinerPrincipalId);
  const entitlement = readText(data.entitlement, 200);
  if (!joinerPrincipalId || !entitlement) return err({ code: 'invalid_input' });
  const id = await repository.request(context, { joinerPrincipalId, entitlement });
  return id ? ok(id) : err({ code: 'not_found' });
}

export async function approveJoinerAccess(context: ExecutionContext, input: unknown, repository: JoinerAccessRepository) {
  if (!hasPermission(context, 'access.joiner_access.approve')) return err({ code: 'forbidden' });
  const id = readId(fields(input).requestId);
  if (!id) return err({ code: 'invalid_input' });
  return await repository.approve(context, id) ? ok(true as const) : err({ code: 'conflict' });
}

export async function provisionJoinerAccess(context: ExecutionContext, input: unknown, repository: JoinerAccessRepository) {
  if (!hasPermission(context, 'access.joiner_access.provision')) return err({ code: 'forbidden' });
  const id = readId(fields(input).requestId);
  if (!id) return err({ code: 'invalid_input' });
  const status = await repository.provision(context, id);
  return status ? ok(status) : err({ code: 'conflict' });
}

export async function getOwnJoinerAccessRequest(context: ExecutionContext, input: unknown, repository: JoinerAccessRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const id = readId(fields(input).requestId);
  if (!id) return err({ code: 'invalid_input' });
  const request = await repository.findOwnRequest(context, id);
  return request ? ok(request) : err({ code: 'not_found' });
}

export async function listOwnJoinerEntitlements(context: ExecutionContext, repository: JoinerAccessRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  return ok(await repository.listOwnEntitlements(context));
}

export async function reviewJoinerProvisioningFailure(context: ExecutionContext, input: unknown, repository: JoinerAccessRepository) {
  if (!hasPermission(context, 'access.joiner_access.provision')) return err({ code: 'forbidden' });
  const { requestId: value, action, reason: rawReason } = fields(input);
  const requestId = readId(value);
  if (!requestId || (action !== 'review' && action !== 'deny')) return err({ code: 'invalid_input' });
  let review: ReviewJoinerProvisioningFailureInput;
  if (action === 'deny') {
    const reason = typeof rawReason === 'string' && rawReason.length <= 1000 && !rawReason.includes('\0')
      ? rawReason.trim() : undefined;
    if (!reason) return err({ code: 'invalid_input' });
    review = { requestId, action, reason };
  } else {
    review = { requestId, action };
  }
  return await repository.reviewFailure(context, review) ? ok(true as const) : err({ code: 'conflict' });
}

export async function requestOwnAssignedRoleAccess(context: ExecutionContext, input: unknown, repository: JoinerAccessRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const entitlement = readText(fields(input).entitlement, 200);
  if (!entitlement) return err({ code: 'invalid_input' });
  const requestId = await repository.request(context, { joinerPrincipalId: context.principal.id, entitlement }, true);
  return requestId ? ok(requestId) : err({ code: 'not_found' });
}
