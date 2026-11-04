import "server-only";
import { randomUUID } from "node:crypto";
import type { ExecutionContext } from "@wyatt/kernel";
import { workspaceHost, workspaceIdFromHost } from "@wyatt/organization/contracts";
import { createWorkspaceExecutionContext } from "@/server/workspace-auth";

export function createCandidateOfferContext(hostHeader: string): ExecutionContext | undefined {
  const baseDomain = process.env.WYATT_ORGANIZATION_BASE_DOMAIN;
  if (!baseDomain) return undefined;
  const organizationId = workspaceIdFromHost(hostHeader, baseDomain);
  if (!organizationId) return undefined;
  return createWorkspaceExecutionContext(organizationId, {
    id: randomUUID() as ExecutionContext["principal"]["id"],
    kind: "client",
    permissions: [],
  });
}
export function createCandidateOfferRouteURL(
  organizationId: ExecutionContext["organizationId"],
  baseDomain: string,
  pathname: string,
  requestURL: string,
): URL {
  const destination = new URL(requestURL);
  if (
    (destination.protocol !== "https:" && destination.protocol !== "http:") ||
    (process.env.NODE_ENV === "production" && destination.protocol !== "https:")
  ) {
    throw new TypeError("Candidate offer redirects require https:// in production and http:// or https:// otherwise");
  }
  destination.hostname = workspaceHost(organizationId, baseDomain);
  destination.pathname = pathname;
  destination.search = "";
  destination.hash = "";
  return destination;
}
