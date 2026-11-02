import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { ContractorMembership, RecordContractorMembershipFromInvitationInput } from '../contracts.ts';
import type { ContractorMembershipRepository } from './ports.ts';

export const CONTRACTOR_MEMBERSHIP_GRANT_PERMISSION = 'access.contractor-membership.grant-from-invitation';

export async function recordContractorMembershipFromInvitation(
  context: ExecutionContext,
  input: unknown,
  repository: ContractorMembershipRepository,
): Promise<Result<ContractorMembership>> {
  if (!isValidInput(input)) return err({ code: 'invalid_input' });
  if (
    context.principal.kind !== 'client'
    || !context.principal.permissions.includes(CONTRACTOR_MEMBERSHIP_GRANT_PERMISSION)
  ) {
    return err({ code: 'forbidden' });
  }

  const membership = await repository.grantFromInvitation({
    organizationId: context.organizationId,
    principalId: input.principalId,
    invitationId: input.invitationId,
    grantedAt: context.now,
  });
  return membership ? ok(membership) : err({ code: 'conflict' });
}

function isValidInput(input: unknown): input is RecordContractorMembershipFromInvitationInput {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return false;
  const record = input as Record<string, unknown>;
  return Object.keys(record).length === 2
    && typeof record.invitationId === 'string'
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(record.invitationId)
    && typeof record.principalId === 'string'
    && record.principalId.trim().length > 0;
}
