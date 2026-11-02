import type { ClaimedWork, DatabaseTransaction, OrganizationClient } from '@wyatt/db';
import type { ExecutionContext, PrincipalId } from '@wyatt/kernel';
import { CONTRACTOR_MEMBERSHIP_GRANT_PERMISSION, recordContractorMembershipFromInvitation } from '@wyatt/service';
import type { WorkHandler } from './main.js';

const invitationRedeemedEventType = 'onboarding.contractor-invitation-redeemed.v1';

export const recordInvitationMembership: WorkHandler = async (
  work: ClaimedWork,
  context: ExecutionContext,
  transaction: DatabaseTransaction,
  _client: OrganizationClient,
): Promise<void> => {
  if (work.kind !== 'outbox' || work.name !== invitationRedeemedEventType) {
    throw new Error('Unexpected work for contractor invitation membership');
  }
  const payload = parsePayload(work.payload);
  const workerContext: ExecutionContext = {
    ...context,
    principal: {
      ...context.principal,
      permissions: [CONTRACTOR_MEMBERSHIP_GRANT_PERMISSION],
    },
  };
  const result = await recordContractorMembershipFromInvitation(workerContext, payload, transaction);
  if (!result.ok) throw new Error(`Contractor membership could not be granted (${result.error.code})`);
};

function parsePayload(value: unknown): { readonly invitationId: string; readonly principalId: PrincipalId } {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('Contractor invitation redemption event payload must be an object');
  }
  const payload = value as Record<string, unknown>;
  if (
    Object.keys(payload).length !== 2
    || typeof payload.invitationId !== 'string'
    || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(payload.invitationId)
    || typeof payload.principalId !== 'string'
    || !payload.principalId.trim()
  ) {
    throw new Error('Contractor invitation redemption event payload is invalid');
  }
  return { invitationId: payload.invitationId, principalId: payload.principalId as PrincipalId };
}
