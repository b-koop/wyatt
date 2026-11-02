import { createHash, randomUUID } from 'node:crypto';
import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { ContractorInvitationRedemption, ContractorInvitationRedeemedEvent } from '../contracts.js';
import type { ContractorInvitationRedemptionEventPublisher, ContractorInvitationRedemptionRepository } from './ports.js';

export interface RedeemContractorInvitationDependencies {
  readonly repository: ContractorInvitationRedemptionRepository;
  readonly eventPublisher: ContractorInvitationRedemptionEventPublisher;
}

export async function redeemContractorInvitation(
  context: ExecutionContext,
  input: unknown,
  dependencies: RedeemContractorInvitationDependencies,
): Promise<Result<ContractorInvitationRedemption>> {
  if (!isValidInput(input)) return err({ code: 'invalid_input' });
  if (context.principal.kind !== 'user' || !context.principal.verifiedContactEmail?.trim()) {
    return err({ code: 'forbidden' });
  }

  const tokenHash = createHash('sha256').update(input.token).digest();
  const invitation = await dependencies.repository.findPendingInvitationByToken(context.organizationId, tokenHash);
  if (!invitation || invitation.expiresAt <= context.now) return err({ code: 'not_found' });
  if (normalizeEmail(invitation.destinationEmail) !== normalizeEmail(context.principal.verifiedContactEmail)) {
    return err({ code: 'forbidden' });
  }

  const redeemed = await dependencies.repository.redeemInvitation(
    context.organizationId,
    invitation.id,
    context.principal.id,
    context.now,
  );
  if (!redeemed) return err({ code: 'conflict' });

  const event: ContractorInvitationRedeemedEvent = {
    id: randomUUID(),
    aggregateId: invitation.id,
    type: 'onboarding.contractor-invitation-redeemed.v1',
    occurredAt: context.now,
    payload: {
      invitationId: invitation.id,
      principalId: context.principal.id,
    },
  };
  await dependencies.eventPublisher.publish(event);

  return ok({
    invitationId: invitation.id,
    organizationId: context.organizationId,
    contractorName: invitation.contractorName,
  });
}

function isValidInput(input: unknown): input is { readonly token: string } {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return false;
  const record = input as Record<string, unknown>;
  return Object.keys(record).length === 1
    && typeof record.token === 'string'
    && /^[A-Za-z0-9_-]{43}$/.test(record.token);
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}
