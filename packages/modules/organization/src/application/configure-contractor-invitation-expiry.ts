import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import { isInitialAdministrator } from '../domain/workspace.ts';
import type { ContractorInvitationExpiry } from '../contracts.ts';
import type { ContractorInvitationExpiryRepository } from './ports.ts';

export async function configureContractorInvitationExpiry(
  context: ExecutionContext,
  expiryDays: number,
  repository: ContractorInvitationExpiryRepository,
): Promise<Result<ContractorInvitationExpiry>> {
  if (!Number.isInteger(expiryDays) || expiryDays < 1 || expiryDays > 90) {
    return err({ code: 'invalid_input' });
  }

  const workspace = await repository.find(context.organizationId);
  if (!workspace) return err({ code: 'not_found' });
  if (!isInitialAdministrator(context.principal.id, workspace.createdByPrincipalId)) {
    return err({ code: 'forbidden' });
  }

  const persistedExpiryDays = await repository.setContractorInvitationExpiryDays(context.organizationId, expiryDays);
  if (persistedExpiryDays === undefined) return err({ code: 'not_found' });
  return ok({ expiryDays: persistedExpiryDays });
}
