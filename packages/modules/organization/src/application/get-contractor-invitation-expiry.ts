import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { ContractorInvitationExpiry } from '../contracts.ts';
import { isInitialAdministrator } from '../domain/workspace.ts';
import type { ContractorInvitationExpiryReader } from './ports.ts';
export async function getContractorInvitationExpiry(
  context: ExecutionContext,
  repository: ContractorInvitationExpiryReader,
): Promise<Result<ContractorInvitationExpiry>> {
  const workspace = await repository.find(context.organizationId);
  if (!workspace) return err({ code: 'not_found' });
  if (context.principal.kind !== 'user' || !isInitialAdministrator(context.principal.id, workspace.createdByPrincipalId)) {
    return err({ code: 'forbidden' });
  }

  const expiryDays = await repository.getContractorInvitationExpiryDays(context.organizationId);
  return expiryDays === undefined ? err({ code: 'not_found' }) : ok({ expiryDays });
}
