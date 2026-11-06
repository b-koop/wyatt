import { err, ok, type PrincipalId, type Result } from '@wyatt/kernel';
import type { CreateWorkspaceInput } from '../contracts.ts';

export function isInitialAdministrator(principalId: PrincipalId, createdByPrincipalId: PrincipalId): boolean {
  return principalId === createdByPrincipalId;
}

export function normalizeCreateWorkspaceInput(input: unknown): Result<CreateWorkspaceInput> {
  if (typeof input !== 'object' || input === null || Array.isArray(input) || !('name' in input) || !('primaryOperatingJurisdiction' in input)) {
    return err({ code: 'invalid_input' });
  }

  const name = input.name;
  const jurisdiction = input.primaryOperatingJurisdiction;
  if (typeof name !== 'string' || typeof jurisdiction !== 'string') return err({ code: 'invalid_input' });

  const normalizedName = name.trim();
  const normalizedJurisdiction = jurisdiction.trim();
  if (!normalizedName || !normalizedJurisdiction) return err({ code: 'invalid_input' });

  return ok({ name: normalizedName, primaryOperatingJurisdiction: normalizedJurisdiction });
}
