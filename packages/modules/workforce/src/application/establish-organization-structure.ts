import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { EstablishOrganizationStructureInput, OrganizationStructure } from '../index.js';

export const CREATE_ORGANIZATION_STRUCTURE_PERMISSION = 'workforce.organization_structure.create';

export interface OrganizationStructureRepository {
  create(organizationId: ExecutionContext['organizationId'], input: EstablishOrganizationStructureInput): Promise<OrganizationStructure>;
}

export interface OrganizationStructureReader {
  list(organizationId: ExecutionContext['organizationId']): Promise<{
    readonly organizationUnits: readonly OrganizationStructure['organizationUnit'][];
    readonly positions: readonly OrganizationStructure['position'][];
  }>;
}

export async function establishOrganizationStructure(
  context: ExecutionContext,
  input: EstablishOrganizationStructureInput,
  repository: OrganizationStructureRepository,
): Promise<Result<OrganizationStructure>> {
  if (!context.principal.permissions.includes(CREATE_ORGANIZATION_STRUCTURE_PERMISSION)) {
    return err({ code: 'forbidden' });
  }
  return ok(await repository.create(context.organizationId, input));
}

export async function listOrganizationStructure(
  context: ExecutionContext,
  reader: OrganizationStructureReader,
): Promise<Result<{
  readonly organizationUnits: readonly OrganizationStructure['organizationUnit'][];
  readonly positions: readonly OrganizationStructure['position'][];
}>> {
  if (!context.principal.permissions.includes(CREATE_ORGANIZATION_STRUCTURE_PERMISSION)) {
    return err({ code: 'forbidden' });
  }
  return ok(await reader.list(context.organizationId));
}
