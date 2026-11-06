import Link from "next/link";
import { headers } from "next/headers";
import { Suspense } from "react";
import { createAuthenticationRouteURL, getWorkspaceAccount } from "@/server/workspace-auth";
import { ContactEmailVerificationForm } from "../contact-email-verification-form";
import * as styles from "../organization-choice.css";

export default function JoinOrganizationPage() {
  return (
    <Suspense fallback={<main className={styles.main} aria-busy="true">Loading invitation options…</main>}>
      <JoinOrganizationContent />
    </Suspense>
  );
}

async function JoinOrganizationContent() {
  const requestHeaders = await headers();
  const account = await getWorkspaceAccount(requestHeaders);

  if (!account) {
    return (
      <main className={styles.main}>
        <h1>Sign in required</h1>
        <p className={styles.muted}>Sign in to Wyatt before joining an organization.</p>
        <Link href="/login">Sign in with GitHub or Discord</Link>
      </main>
    );
  }

  if (!account.emailVerified) {
    return (
      <main className={styles.main}>
        <h1>Verify your contact email</h1>
        <p className={styles.muted}>Verify a contact email before continuing with an organization invitation.</p>
        <ContactEmailVerificationForm
          callbackURL={createAuthenticationRouteURL("/onboarding/organization/join").toString()}
        />
      </main>
    );
  }

  return (
    <main className={styles.main}>
      <header>
        <h1>Continue with an invitation</h1>
        <p className={styles.muted}>
          A valid invitation is required to join an organization. Administrator approval alone does not authorize membership.
        </p>
      </header>
      <p className={styles.muted}>Open the contractor invitation link sent by the organization to continue.</p>
      <Link href="/onboarding/organization">Choose another organization path</Link>
    </main>
  );
}
