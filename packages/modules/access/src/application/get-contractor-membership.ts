import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { ContractorMembership } from '../contracts.ts';
import type { ContractorMembershipRepository } from './ports.ts';

export async function getContractorMembership(
  context: ExecutionContext,
  input: unknown,
  repository: ContractorMembershipRepository,
): Promise<Result<ContractorMembership>> {
  if (typeof input !== 'object' || input === null || Array.isArray(input) || Object.keys(input).length !== 0) {
    return err({ code: 'invalid_input' });
  }
  if (context.principal.kind !== 'user' || !context.principal.verifiedContactEmail?.trim()) {
    return err({ code: 'unauthenticated' });
  }

  const membership = await repository.find(context.organizationId, context.principal.id, context.now);
  return membership ? ok(membership) : err({ code: 'not_found' });
}
