import type { OrganizationId, PrincipalId } from '@wyatt/kernel';

export interface CreateWorkspaceInput {
  readonly name: string;
  readonly primaryOperatingJurisdiction: string;
}

export interface Workspace {
  readonly id: OrganizationId;
  readonly name: string;
  readonly primaryOperatingJurisdiction: string;
  readonly createdByPrincipalId: PrincipalId;
  readonly isInitialAdministrator: boolean;
  readonly host: string;
}

export interface ConfigureContractorInvitationExpiryInput {
  readonly expiryDays: number;
}

export interface ContractorInvitationExpiry {
  readonly expiryDays: number;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const DOMAIN_LABEL_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

export function normalizeOrganizationBaseDomain(value: string): string {
  const domain = value.trim().toLowerCase().replace(/\.$/, '');
  if (!domain || domain.split('.').some((label) => !DOMAIN_LABEL_PATTERN.test(label))) {
    throw new TypeError('WYATT_ORGANIZATION_BASE_DOMAIN must be a hostname without scheme, port, or path');
  }
  return domain;
}

export function workspaceHost(organizationId: OrganizationId, baseDomain: string): string {
  const id = String(organizationId).toLowerCase();
  if (!UUID_PATTERN.test(id)) throw new TypeError('Workspace organization ID must be a UUID');
  return `workspace-${id}.${normalizeOrganizationBaseDomain(baseDomain)}`;
}

export function workspaceIdFromHost(hostHeader: string, baseDomain: string): OrganizationId | undefined {
  const domain = normalizeOrganizationBaseDomain(baseDomain);
  if (!hostHeader || /[\\/@?#]/.test(hostHeader)) return undefined;

  let hostname: string;
  try {
    hostname = new URL(`http://${hostHeader}`).hostname.toLowerCase();
  } catch {
    return undefined;
  }

  const suffix = `.${domain}`;
  if (!hostname.endsWith(suffix)) return undefined;
  const match = /^workspace-([0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i.exec(hostname.slice(0, -suffix.length));
  return match?.[1] as OrganizationId | undefined;
}
