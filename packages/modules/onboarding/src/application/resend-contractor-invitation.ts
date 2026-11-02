import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { ContractorInvitation, ContractorInvitationIssuedEvent } from '../contracts.ts';
import type {
  ContractorInvitationEventPublisher,
  ContractorInvitationRepository,
  WorkspaceAdministratorReader,
} from './ports.ts';

export interface ResendContractorInvitationDependencies {
  readonly transaction: unknown;
  readonly repository: ContractorInvitationRepository;
  readonly workspaceAdministrator: WorkspaceAdministratorReader;
  readonly eventPublisher: ContractorInvitationEventPublisher;
}

export async function resendContractorInvitation(
  context: ExecutionContext,
  invitationId: string,
  dependencies: ResendContractorInvitationDependencies,
): Promise<Result<ContractorInvitation>> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(invitationId)) return err({ code: 'invalid_input' });
  if (context.principal.kind !== 'user' || !(await dependencies.workspaceAdministrator.isInitialAdministrator(context, dependencies.transaction))) {
    return err({ code: 'forbidden' });
  }

  const existing = await dependencies.repository.findPendingInvitation(context.organizationId, invitationId);
  if (!existing) return err({ code: 'not_found' });
  const identity = await dependencies.repository.findContractingBusinessIdentity(context.organizationId);
  if (!identity) return err({ code: 'not_found' });

  const token = randomBytes(32).toString('base64url');
  const saved = await dependencies.repository.rotatePendingInvitationToken(
    context.organizationId,
    invitationId,
    createHash('sha256').update(token).digest(),
  );
  if (!saved) return err({ code: 'conflict' });

  const event: ContractorInvitationIssuedEvent = {
    id: randomUUID(),
    aggregateId: invitationId,
    type: 'onboarding.contractor-invitation-issued.v1',
    occurredAt: new Date(context.now),
    payload: {
      invitationId,
      token,
      contractorName: saved.contractorName,
      destinationEmail: saved.destinationEmail,
      businessName: identity.legalName,
      expiresAt: saved.expiresAt.toISOString(),
    },
  };
  await dependencies.eventPublisher.publish(event);
  return ok({
    id: saved.id,
    contractorName: saved.contractorName,
    destinationEmail: saved.destinationEmail,
    expiresAt: saved.expiresAt,
    status: 'pending',
  });
}
