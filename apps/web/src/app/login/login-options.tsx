"use client";

import { useState } from "react";
import { startSocialSignIn } from "@wyatt/auth-adapter-better-auth/client";
import type { SocialProviderChoice } from "@wyatt/auth-adapter-better-auth";
import { Button } from "@wyatt/ui";
import * as styles from "./login.css";

interface LoginOptionsProps {
  readonly providers: readonly SocialProviderChoice[];
  readonly callbackURL: string;
  readonly initialError?: string;
}

export function LoginOptions({ providers, callbackURL, initialError }: LoginOptionsProps) {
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

  async function signInWithLocalTestAccount(): Promise<void> {
    setError(undefined);
    try {
      const response = await fetch("/api/dev-oauth/test-account", {
        method: "POST",
        credentials: "same-origin",
      });
      if (!response.ok) throw new Error("Local test-account sign-in is unavailable");
      await startSocialSignIn("development-github", callbackURL, "/login");
    } catch {
      setError("Wyatt could not start sign-in with the local test account. Try again.");
    }
  }

  return (
    <main className={styles.main}>
      <header className={styles.heading}>
        <h1>Create a Wyatt account</h1>
        <p className={styles.muted}>Choose a provider to create your account.</p>
      </header>
      <ul className={styles.providerList}>
        {providers.map((provider) => (
          <li key={provider.providerId}>
            <Button onClick={() => signUpWith(provider)}>Sign up with {provider.name}</Button>
          </li>
        ))}
        {hasDevelopmentProvider && (
          <li>
            <Button onClick={signInWithLocalTestAccount}>Use local test account</Button>
          </li>
        )}
      </ul>
      {error && <p role="alert">{error}</p>}
    </main>
  );
}
