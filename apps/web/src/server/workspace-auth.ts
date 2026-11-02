import "server-only";
import type { ExecutionContext, OrganizationId, Principal } from "@wyatt/kernel";
import { workspaceHost } from "@wyatt/organization/contracts";
import { getAuthAdapter } from "@/server/auth";

export const CONTRACTOR_INVITATION_COOKIE = "wyatt-contractor-invitation";

export interface WorkspaceAccount {
  readonly email: string;
  readonly emailVerified: boolean;
  readonly principal: Principal;
}

export async function getWorkspaceAccount(requestHeaders: Headers): Promise<WorkspaceAccount | undefined> {
  const session = await getAuthAdapter().auth.api.getSession({ headers: requestHeaders });
  if (!session) return undefined;

  const emailVerified = session.user.emailVerified;
  return {
    email: session.user.email,
    emailVerified,
    principal: {
      id: session.user.id as Principal["id"],
      kind: "user",
      permissions: emailVerified ? ["organization.create"] : [],
      ...(emailVerified ? { verifiedContactEmail: session.user.email } : {}),
    },
  };
}

export function createWorkspaceExecutionContext(
  organizationId: OrganizationId,
  principal: Principal,
): ExecutionContext {
  return { organizationId, principal, now: new Date() };
}

export function createAuthenticationRouteURL(pathname: string): URL {
  const baseURL = process.env.BETTER_AUTH_URL;
  if (!baseURL) throw new Error("BETTER_AUTH_URL is required for authentication routes");
  return new URL(pathname, baseURL);
}

export function createWorkspaceRouteURL(organizationId: OrganizationId, baseDomain: string, pathname: string): URL {
  const destination = createAuthenticationRouteURL(pathname);
  destination.hostname = workspaceHost(organizationId, baseDomain);
  return destination;
}
