import Link from "next/link";
import { headers } from "next/headers";
import { Suspense } from "react";
import { getWorkspaceAccount } from "@/server/workspace-auth";
import * as styles from "../organization-choice.css";
import { ContactEmailVerificationForm } from "../contact-email-verification-form";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function CreateWorkspacePage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<main className={styles.main} aria-busy="true">Loading workspace form…</main>}>
      <CreateWorkspaceContent searchParams={searchParams} />
    </Suspense>
  );
}

async function CreateWorkspaceContent({ searchParams }: { searchParams: SearchParams }) {
  const [requestHeaders, query] = await Promise.all([headers(), searchParams]);
  const account = await getWorkspaceAccount(requestHeaders);

  if (!account) {
    return (
      <main className={styles.main}>
        <h1>Sign in required</h1>
        <p className={styles.muted}>Sign in to create a Wyatt workspace.</p>
        <Link href="/login">Sign in with GitHub or Discord</Link>
      </main>
    );
  }

  if (!account.emailVerified) {
    return (
      <main className={styles.main}>
        <h1>Verify your contact email</h1>
        <p className={styles.muted}>Verify a contact email before creating a workspace.</p>
        <ContactEmailVerificationForm />
      </main>
    );
  }

  const errorValue = query.error;
  const errorCode = Array.isArray(errorValue) ? errorValue[0] : errorValue;
  const errorMessage = errorCode === "invalid-input"
    ? "Enter both a workspace name and primary operating jurisdiction."
    : errorCode === "creation-failed"
      ? "Wyatt could not create this workspace. Try again."
      : undefined;

  return (
    <main className={styles.main}>
      <header>
        <h1>Create your workspace</h1>
        <p className={styles.muted}>Signed in as {account.email}</p>
      </header>
      {errorMessage ? <p className={styles.error} role="alert">{errorMessage}</p> : null}
      <form className={styles.form} action="/api/organization/create" method="post">
        <label className={styles.field}>
          <span>Workspace name</span>
          <input className={styles.input} name="name" type="text" required />
        </label>
        <label className={styles.field}>
          <span>Primary operating jurisdiction</span>
          <input className={styles.input} name="primaryOperatingJurisdiction" type="text" required />
        </label>
        <button className={styles.submit} type="submit">Create workspace</button>
      </form>
    </main>
  );
}
