import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { ContractorInvitation, ContractorInvitationIssuedEvent, IssueContractorInvitationInput } from '../contracts.ts';
import type {
  ContractorInvitationEventPublisher,
  ContractorInvitationExpiryReader,
  ContractorInvitationRepository,
  WorkspaceAdministratorReader,
} from './ports.ts';

export interface IssueContractorInvitationDependencies {
  readonly transaction: unknown;
  readonly repository: ContractorInvitationRepository;
  readonly workspaceAdministrator: WorkspaceAdministratorReader;
  readonly invitationExpiry: ContractorInvitationExpiryReader;
  readonly eventPublisher: ContractorInvitationEventPublisher;
}

export async function issueContractorInvitation(
  context: ExecutionContext,
  input: unknown,
  dependencies: IssueContractorInvitationDependencies,
): Promise<Result<ContractorInvitation>> {
  if (!isValidInput(input)) return err({ code: 'invalid_input' });
  if (context.principal.kind !== 'user' || !(await dependencies.workspaceAdministrator.isInitialAdministrator(context, dependencies.transaction))) {
    return err({ code: 'forbidden' });
  }

  const identity = await dependencies.repository.findContractingBusinessIdentity(context.organizationId);
  if (!identity) return err({ code: 'not_found' });
  const expiryDays = await dependencies.invitationExpiry.getConfiguredExpiryDays(context, dependencies.transaction);
  if (expiryDays === undefined || !Number.isInteger(expiryDays) || expiryDays < 1 || expiryDays > 90) {
    return err({ code: 'conflict' });
  }

  const contractorName = input.contractorName.trim();
  const destinationEmail = input.destinationEmail.trim().toLowerCase();
  const issuedAt = new Date(context.now);
  const expiresAt = new Date(issuedAt);
  expiresAt.setUTCDate(expiresAt.getUTCDate() + expiryDays);
  const token = randomBytes(32).toString('base64url');
  const invitationId = randomUUID();
  const saved = await dependencies.repository.saveInvitation({
    id: invitationId,
    organizationId: context.organizationId,
    contractorName,
    destinationEmail,
    tokenHash: createHash('sha256').update(token).digest(),
    expiresAt,
    status: 'pending',
    issuedByPrincipalId: context.principal.id,
    issuedAt,
  });
  if (!saved) return err({ code: 'conflict' });

  const event: ContractorInvitationIssuedEvent = {
    id: randomUUID(),
    aggregateId: invitationId,
    type: 'onboarding.contractor-invitation-issued.v1',
    occurredAt: issuedAt,
    payload: {
      invitationId,
      token,
      contractorName,
      destinationEmail,
      businessName: identity.legalName,
      expiresAt: expiresAt.toISOString(),
    },
  };
  await dependencies.eventPublisher.publish(event);
  return ok({ id: saved.id, contractorName, destinationEmail, expiresAt, status: 'pending' });
}

function isValidInput(input: unknown): input is IssueContractorInvitationInput {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return false;
  const record = input as Record<string, unknown>;
  if (Object.keys(record).length !== 2 || !('contractorName' in record) || !('destinationEmail' in record)) return false;
  return typeof record.contractorName === 'string'
    && record.contractorName.trim().length > 0
    && !/[\u0000-\u001f\u007f]/.test(record.contractorName)
    && typeof record.destinationEmail === 'string'
    && record.destinationEmail.trim().length <= 254
    && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(record.destinationEmail.trim());
}
