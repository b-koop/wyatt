import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { Workspace } from '../contracts.ts';
import { workspaceHost } from '../contracts.ts';
import type { WorkspaceRepository } from './ports.ts';
import { normalizeCreateWorkspaceInput, isInitialAdministrator } from '../domain/workspace.ts';

export async function createWorkspace(
  context: ExecutionContext,
  input: unknown,
  repository: WorkspaceRepository,
  baseDomain: string,
): Promise<Result<Workspace>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('organization.create')) {
    return err({ code: 'forbidden' });
  }
  const normalized = normalizeCreateWorkspaceInput(input);
  if (!normalized.ok) return normalized;

  const record = await repository.create({
    id: context.organizationId,
    name: normalized.value.name,
    primaryOperatingJurisdiction: normalized.value.primaryOperatingJurisdiction,
    createdByPrincipalId: context.principal.id,
  });

  return ok({
    ...record,
    host: workspaceHost(record.id, baseDomain),
    isInitialAdministrator: isInitialAdministrator(context.principal.id, record.createdByPrincipalId),
  });
}

