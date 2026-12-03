"use client";

import { useState, useSyncExternalStore } from "react";
import { ContactEmailVerificationForm } from "../onboarding/organization/contact-email-verification-form";
import { startSocialSignIn } from "@wyatt/auth-adapter-better-auth/client";
import type { SocialProviderChoice } from "@wyatt/auth-adapter-better-auth";
import { Button } from "@wyatt/ui";
import * as styles from "./login.css";

interface LoginOptionsProps {
  readonly providers: readonly SocialProviderChoice[];
  readonly callbackURL: string;
  readonly initialError?: string;
  readonly showInvitationEmailPrompt?: boolean;
  readonly verificationCallbackURL?: string;

}

const subscribeToHydration = () => () => {};
const clientHasHydrated = () => true;
const serverHasHydrated = () => false;

export function LoginOptions({ providers, callbackURL, initialError, showInvitationEmailPrompt, verificationCallbackURL }: LoginOptionsProps) {
  // Provider buttons require client event handlers, so keep them disabled in the server HTML.
  const canStartSignIn = useSyncExternalStore(subscribeToHydration, clientHasHydrated, serverHasHydrated);
  const [error, setError] = useState<string | undefined>(initialError);
  const hasDevelopmentProvider = providers.some((provider) => provider.providerId === "development-github");

  async function signUpWith(provider: SocialProviderChoice): Promise<void> {
    setError(undefined);
    try {
      await startSocialSignIn(provider.providerId, callbackURL, "/login");
    } catch {
      setError(`Wyatt could not start sign-up with ${provider.name}. Try again.`);
    }
  }

  async function signInWithLocalTestAccount(account: "local" | "small-business-admin" | "contractor"): Promise<void> {
    setError(undefined);
    try {
      const response = await fetch("/api/dev-oauth/test-account", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ account }),
      });
      if (!response.ok) throw new Error("Local test-account sign-in is unavailable");
      await startSocialSignIn("development-github", callbackURL, "/login");
    } catch {
      setError("Wyatt could not start sign-in with the local test account. Try again.");
    }
  }

  return (
    <main className={styles.main}>
      {showInvitationEmailPrompt ? (
        <>
          <header className={styles.heading}>
            <h1>Verify your invitation email</h1>
            <p className={styles.muted}>Enter the email address that received your contractor invitation. Wyatt will grant organization access only after you verify it.</p>
          </header>
          <ContactEmailVerificationForm callbackURL={verificationCallbackURL} />
        </>
      ) : (
        <>
          <header className={styles.heading}>
            <h1>Create a Wyatt account</h1>
            <p className={styles.muted}>Choose a provider to create your account.</p>
          </header>
          <ul className={styles.providerList}>
            {providers.map((provider) => (
              <li key={provider.providerId}>
                <Button disabled={!canStartSignIn} onClick={() => signUpWith(provider)}>Sign up with {provider.name}</Button>
              </li>
            ))}
            {hasDevelopmentProvider && (
              <li>
                <Button disabled={!canStartSignIn} onClick={() => signInWithLocalTestAccount("local")}>Use local test account</Button>
                <Button disabled={!canStartSignIn} onClick={() => signInWithLocalTestAccount("small-business-admin")}>Use small-business test account</Button>
                <Button disabled={!canStartSignIn} onClick={() => signInWithLocalTestAccount("contractor")}>Use contractor test account</Button>
              </li>
            )}
          </ul>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </main>
  );
}
