import "server-only";

import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { workspaceIdFromHost } from "@wyatt/organization/contracts";
import { createWorkspaceExecutionContext, getWorkspaceAccount } from "@/server/workspace-auth";

export async function getRoleSetupContext() {
  const requestHeaders = await headers();
  const baseDomain = process.env.WYATT_ORGANIZATION_BASE_DOMAIN;
  const organizationId = baseDomain
    ? workspaceIdFromHost(requestHeaders.get("host") ?? "", baseDomain)
    : undefined;
  if (!organizationId) notFound();

  const account = await getWorkspaceAccount(requestHeaders);
  if (!account) return { kind: "signed-out" } as const;
  if (!account.emailVerified) return { kind: "unverified" } as const;

  return { kind: "ready", context: createWorkspaceExecutionContext(organizationId, account.principal) } as const;
}
