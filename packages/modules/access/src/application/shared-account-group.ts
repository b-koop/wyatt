import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { err, ok, type ExecutionContext } from '@wyatt/kernel';

export type CreateSharedAccountGroupInput = {
  accountReference: string;
  rotateOnDeparture: boolean;
  memberPrincipalIds: readonly string[];
};
export type RemoveSharedAccountGroupMemberInput = { groupId: string; memberPrincipalId: string };
export type SharedAccountGroupCreated = { groupId: string; authenticator: string };
export type SharedAccountGroupDeparture = { rotated: boolean; authenticator?: string };

export interface SharedAccountGroupRepository {
  create(context: ExecutionContext, input: CreateSharedAccountGroupInput, digest: string): Promise<string | undefined>;
  removeMember(context: ExecutionContext, input: RemoveSharedAccountGroupMemberInput, nextDigest: string): Promise<boolean | undefined>;
  findOwnAuthenticatorDigest(context: ExecutionContext, groupId: string): Promise<string | undefined>;
}

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
function object(input: unknown) {
  return input && typeof input === 'object' ? input as Record<string, unknown> : {};
}
function digest(authenticator: string) {
  return createHash('sha256').update(authenticator).digest('hex');
}
function canManage(context: ExecutionContext) {
  return context.principal.kind === 'user' && context.principal.permissions.includes('access.shared_account.manage');
}

export async function createSharedAccountGroup(context: ExecutionContext, input: unknown, repository: SharedAccountGroupRepository) {
  if (!canManage(context)) return err({ code: 'forbidden' });
  const { accountReference: rawReference, rotateOnDeparture, memberPrincipalIds: members } = object(input);
  const accountReference = typeof rawReference === 'string' && rawReference.length <= 200 && !rawReference.includes('\0')
    ? rawReference.trim() : undefined;
  if (!accountReference || typeof rotateOnDeparture !== 'boolean' || !Array.isArray(members) || !members.length || members.length > 200) {
    return err({ code: 'invalid_input' });
  }
  const memberPrincipalIds = new Set<string>();
  for (const member of members) {
    if (typeof member !== 'string' || !uuid.test(member)) return err({ code: 'invalid_input' });
    memberPrincipalIds.add(member.toLowerCase());
  }
  const authenticator = randomBytes(32).toString('base64url');
  const groupId = await repository.create(context, { accountReference, rotateOnDeparture, memberPrincipalIds: [...memberPrincipalIds] }, digest(authenticator));
  return groupId ? ok({ groupId, authenticator } satisfies SharedAccountGroupCreated) : err({ code: 'conflict' });
}

export async function removeSharedAccountGroupMember(context: ExecutionContext, input: unknown, repository: SharedAccountGroupRepository) {
  if (!canManage(context)) return err({ code: 'forbidden' });
  const { groupId, memberPrincipalId } = object(input);
  if (typeof groupId !== 'string' || !uuid.test(groupId) || typeof memberPrincipalId !== 'string' || !uuid.test(memberPrincipalId)) {
    return err({ code: 'invalid_input' });
  }
  const authenticator = randomBytes(32).toString('base64url');
  const rotated = await repository.removeMember(context, { groupId, memberPrincipalId: memberPrincipalId.toLowerCase() }, digest(authenticator));
  if (rotated === undefined) return err({ code: 'not_found' });
  return ok({ rotated, ...(rotated ? { authenticator } : {}) } satisfies SharedAccountGroupDeparture);
}

export async function verifyOwnSharedAccountAuthenticator(context: ExecutionContext, input: unknown, repository: SharedAccountGroupRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const { groupId, authenticator } = object(input);
  if (typeof groupId !== 'string' || !uuid.test(groupId) || typeof authenticator !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(authenticator)) {
    return err({ code: 'invalid_input' });
  }
  const expected = await repository.findOwnAuthenticatorDigest(context, groupId);
  if (!expected || !timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(digest(authenticator), 'hex'))) {
    return err({ code: 'not_found' });
  }
  return ok(true as const);
}
