import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { Workspace } from '../contracts.ts';
import { workspaceHost } from '../contracts.ts';
import type { WorkspaceRepository } from './ports.ts';
import { isInitialAdministrator } from '../domain/workspace.ts';

export async function getWorkspace(
  context: ExecutionContext,
  repository: WorkspaceRepository,
  baseDomain: string,
): Promise<Result<Workspace>> {
  const record = await repository.find(context.organizationId);
  if (!record) return err({ code: 'not_found' });
  if (!isInitialAdministrator(context.principal.id, record.createdByPrincipalId)) {
    return err({ code: 'forbidden' });
  }

  return ok({
    ...record,
    host: workspaceHost(record.id, baseDomain),
    isInitialAdministrator: true,
  });
}
