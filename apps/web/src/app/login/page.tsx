import { Suspense } from "react";
import { connection } from "next/server";
import { cookies, headers } from "next/headers";
import { workspaceIdFromHost } from "@wyatt/organization/contracts";
import { getAuthAdapter } from "@/server/auth";
import { CONTRACTOR_INVITATION_COOKIE, createWorkspaceRouteURL } from "@/server/workspace-auth";
import { testAccounts, testSignInEnabled } from "@/server/test-accounts";
import { signInWithTestAccount } from "./test-account-actions";
import { LoginOptions } from "./login-options";
import * as styles from "./login.css";

interface LoginPageProps {
  readonly searchParams: Promise<{ readonly error?: string | string[]; readonly next?: string | string[] }>;
}

function internalCallbackPath(value: string | string[] | undefined): string | undefined {
  const candidate = Array.isArray(value) ? value[0] : value;
  if (!candidate?.startsWith("/") || candidate.startsWith("//") || candidate.includes("\\")) return undefined;
  try {
    const url = new URL(candidate, "https://wyatt.invalid");
    if (url.origin !== "https://wyatt.invalid") return undefined;
    return `${url.pathname}${url.search}`;
  } catch {
    return undefined;
  }
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <Suspense fallback={<main className={styles.main} aria-busy="true">Loading sign-up options…</main>}>
      <ConfiguredLoginOptions searchParams={searchParams} />
    </Suspense>
  );
}

async function ConfiguredLoginOptions({ searchParams }: LoginPageProps) {
  await connection();
  const requestHeaders = await headers();
  const cookieStore = await cookies();
  const providers = getAuthAdapter().providers;
  const baseDomain = process.env.WYATT_ORGANIZATION_BASE_DOMAIN;
  if (!baseDomain) throw new Error("WYATT_ORGANIZATION_BASE_DOMAIN is required for workspace host resolution");
  const workspaceId = workspaceIdFromHost(requestHeaders.get("host") ?? "", baseDomain);
  const hasInvitation = cookieStore.has(CONTRACTOR_INVITATION_COOKIE);
  const session = workspaceId && hasInvitation
    ? await getAuthAdapter().auth.api.getSession({ headers: requestHeaders })
    : null;
  const query = await searchParams;
  let callbackURL = internalCallbackPath(query.next) ?? "/settings/connected-accounts";
  if (workspaceId) {
    const callbackPath = hasInvitation ? "/api/contractor-invitation/redeem" : "/";
    callbackURL = createWorkspaceRouteURL(workspaceId, baseDomain, callbackPath).toString();
  }
  const error = query.error;
  const errorCode = Array.isArray(error) ? error[0] : error;
  const showInvitationEmailPrompt = Boolean(
    session && hasInvitation && (!session.user.emailVerified || errorCode === "invitation-email-mismatch"),
  );
  const verificationCallbackURL = showInvitationEmailPrompt && workspaceId
    ? createWorkspaceRouteURL(workspaceId, baseDomain, "/api/contractor-invitation/redeem").toString()
    : undefined;
  const initialError = errorCode
    ? {
        access_denied: "Sign-in was cancelled. Choose a provider to try again.",
        "invitation-invalid": "This contractor invitation is invalid or expired. Ask the organization for a new invitation.",
        "invitation-contact-email-required": "Verify your contact email before continuing from the invitation.",
        "invitation-email-mismatch": "Your verified contact email must match the invitation email. Verify that address below to continue.",
      }[errorCode] ?? "Sign-in could not be completed. Choose a provider to try again."
    : undefined;
  return (
    <>
      <LoginOptions
        providers={providers}
        callbackURL={callbackURL}
        initialError={initialError}
        showInvitationEmailPrompt={showInvitationEmailPrompt}
        verificationCallbackURL={verificationCallbackURL}
      />
      {testSignInEnabled(requestHeaders.get("host")) && (
        <section className={styles.main} aria-labelledby="test-accounts">
          <h2 id="test-accounts">Test accounts</h2>
          <form action={signInWithTestAccount}>
            {testAccounts.map(({ id, role }) => (
              <button key={id} name="account" value={id} type="submit">{role}</button>
            ))}
          </form>
        </section>
      )}
    </>
  );
}
