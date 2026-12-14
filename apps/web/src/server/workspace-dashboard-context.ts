import "server-only";
import type { ExecutionContext } from "@wyatt/kernel";
import { workspaceIdFromHost } from "@wyatt/organization/contracts";
import { createWorkspaceExecutionContext, getWorkspaceAccount } from "./workspace-auth";
import { getWyatt } from "./wyatt";

export async function resolveDashboardPermissions(context: ExecutionContext): Promise<ExecutionContext> {
  const result = await getWyatt().modules.access.getOwnWorkspacePermissions(context, {});
  const permissions = result.ok ? result.value : [];
  return {
    ...context,
    principal: { ...context.principal, permissions: [...context.principal.permissions, ...permissions] },
  };
}

export async function getVerifiedWorkspaceDashboardContext(requestHeaders: Headers): Promise<ExecutionContext | undefined> {
  const baseDomain = process.env.WYATT_ORGANIZATION_BASE_DOMAIN;
  if (!baseDomain) return undefined;
  const organizationId = workspaceIdFromHost(requestHeaders.get("host") ?? "", baseDomain);
  if (!organizationId) return undefined;
  const account = await getWorkspaceAccount(requestHeaders);
  if (!account?.emailVerified) return undefined;

  return resolveDashboardPermissions(createWorkspaceExecutionContext(organizationId, account.principal));
}
