import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { ContractingBusinessIdentity, RecordContractingBusinessIdentityInput } from '../contracts.js';
import type { ContractingBusinessIdentityRepository, WorkspaceAdministratorReader } from './ports.js';

function normalizeInput(input: unknown): Result<RecordContractingBusinessIdentityInput> {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return err({ code: 'invalid_input' });
  const fields = Object.keys(input);
  if (fields.length !== 2 || !fields.includes('legalName') || !fields.includes('businessAddress')) return err({ code: 'invalid_input' });

  const candidate = input as RecordContractingBusinessIdentityInput;
  if (typeof candidate.legalName !== 'string' || typeof candidate.businessAddress !== 'string') return err({ code: 'invalid_input' });
  const legalName = candidate.legalName.trim();
  const businessAddress = candidate.businessAddress.trim();
  if (!legalName || !businessAddress) return err({ code: 'invalid_input' });
  return ok({ legalName, businessAddress });
}

export async function recordContractingBusinessIdentity(
  context: ExecutionContext,
  input: unknown,
  transaction: unknown,
  repository: ContractingBusinessIdentityRepository,
  workspaceAdministrator: WorkspaceAdministratorReader,
): Promise<Result<ContractingBusinessIdentity>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });

  const normalized = normalizeInput(input);
  if (!normalized.ok) return normalized;
  if (!await workspaceAdministrator.isInitialAdministrator(context, transaction)) return err({ code: 'forbidden' });

  const saved = await repository.save({
    organizationId: context.organizationId,
    ...normalized.value,
    confirmedByPrincipalId: context.principal.id,
    confirmedAt: context.now,
  });
  return ok({ legalName: saved.legalName, businessAddress: saved.businessAddress });
}
