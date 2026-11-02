import { getWorkspaceAccount } from "@/server/workspace-auth";
import { getWyatt } from "@/server/wyatt";

export async function POST(request: Request): Promise<Response> {
  const configuredAuthUrl = requiredEnvironment("BETTER_AUTH_URL");
  const rootUrl = new URL(configuredAuthUrl);
  const requestHost = request.headers.get("host");
  if (
    request.headers.get("origin") !== rootUrl.origin
    || requestHost?.toLowerCase() !== rootUrl.host.toLowerCase()
  ) {
    return new Response(null, { status: 403 });
  }

  const account = await getWorkspaceAccount(request.headers);
  if (!account) return Response.redirect(new URL("/login", rootUrl), 303);
  if (!account.emailVerified) {
    return redirectToCreateForm(rootUrl, "verification-required");
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return new Response(null, { status: 400 });
  }
  const name = form.get("name");
  const jurisdiction = form.get("primaryOperatingJurisdiction");
  const result = await getWyatt().bootstrap.organization.createWorkspace(account.principal, {
    name: typeof name === "string" ? name : "",
    primaryOperatingJurisdiction: typeof jurisdiction === "string" ? jurisdiction : "",
  });

  if (!result.ok) {
    return redirectToCreateForm(rootUrl, result.error.code === "invalid_input" ? "invalid-input" : "creation-failed");
  }

  const workspaceUrl = new URL(rootUrl.toString());
  workspaceUrl.hostname = result.value.host;
  workspaceUrl.pathname = "/";
  workspaceUrl.search = "";
  workspaceUrl.hash = "";
  return Response.redirect(workspaceUrl, 303);
}

function redirectToCreateForm(rootUrl: URL, error: string): Response {
  const destination = new URL("/onboarding/organization/create", rootUrl);
  destination.searchParams.set("error", error);
  return Response.redirect(destination, 303);
}

function requiredEnvironment(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required for organization creation`);
  return value;
}
