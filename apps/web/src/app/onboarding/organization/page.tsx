import Link from "next/link";
import { headers } from "next/headers";
import { Suspense } from "react";
import { getAuthAdapter } from "@/server/auth";
import { OrganizationChoice } from "./organization-choice";
import * as styles from "./organization-choice.css";

export default function OrganizationOnboardingPage() {
  return (
    <Suspense fallback={<main className={styles.main} aria-busy="true">Loading organization options…</main>}>
      <OrganizationOnboardingContent />
    </Suspense>
  );
}

async function OrganizationOnboardingContent() {
  const requestHeaders = await headers();
  const session = await getAuthAdapter().auth.api.getSession({ headers: requestHeaders });

  if (!session) {
    return (
      <main className={styles.main}>
        <h1>Sign in required</h1>
        <p className={styles.muted}>Sign in to Wyatt before choosing an organization path.</p>
        <Link href="/login">Sign in with GitHub or Discord</Link>
      </main>
    );
  }

  return <OrganizationChoice email={session.user.email} />;
}
