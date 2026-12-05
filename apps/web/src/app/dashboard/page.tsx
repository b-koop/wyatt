import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getTestAccount, testSignInEnabled } from "@/server/test-accounts";
import { signOutOfTestAccount } from "../login/test-account-actions";
import * as styles from "../page.css";

export default function DashboardPage() {
  return (
    <Suspense fallback={<main className={styles.main} aria-busy="true">Loading Wyatt…</main>}>
      <TestDashboard />
    </Suspense>
  );
}

async function TestDashboard() {
  const host = (await headers()).get("host");
  if (!testSignInEnabled(host)) notFound();

  const account = await getTestAccount(host);
  if (!account) {
    return (
      <main className={styles.main}>
        <h1>Sign in required</h1>
        <Link href="/login">Choose a test account</Link>
      </main>
    );
  }

  return (
    <main className={styles.main}>
      <header className={styles.header}>
        <h1 className={styles.title}>Wyatt</h1>
      </header>
      <section aria-label="Test session">
        <p>Signed in as {account.email}</p>
        <p>Role: {account.role}</p>
        <form action={signOutOfTestAccount}><button type="submit">Sign out</button></form>
      </section>
    </main>
  );
}
