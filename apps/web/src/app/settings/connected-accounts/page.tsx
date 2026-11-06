import { headers } from "next/headers";
import { Suspense } from "react";
import { getAuthAdapter } from "@/server/auth";
import { AccountLinks } from "./account-links";
import * as styles from "./connected-accounts.css";

export default function ConnectedAccountsPage() {
  return (
    <Suspense fallback={<main className={styles.main} aria-busy="true">Loading connected accounts…</main>}>
      <ConnectedAccountsContent />
    </Suspense>
  );
}

async function ConnectedAccountsContent() {
  const requestHeaders = await headers();
  const { auth, providers } = getAuthAdapter();
  const session = await auth.api.getSession({ headers: requestHeaders });

  if (!session) {
    return (
      <main className={styles.main}>
        <h1>Sign in required</h1>
        <p className={styles.muted}>Sign in to Wyatt before managing connected accounts.</p>
      </main>
    );
  }

  const accounts = await auth.api.listUserAccounts({ headers: requestHeaders });
  return (
    <AccountLinks
      email={session.user.email}
      providers={providers}
      linkedProviderIds={accounts.map((account) => account.providerId)}
    />
  );
}
