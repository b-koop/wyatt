"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { linkSocialIdentity, signOutFromWyatt } from "@wyatt/auth-adapter-better-auth/client";
import { Button } from "@wyatt/ui";
import type { SocialProviderChoice } from "@wyatt/auth-adapter-better-auth";
import * as styles from "./connected-accounts.css";


interface AccountLinksProps {
  readonly email: string;
  readonly providers: readonly SocialProviderChoice[];
  readonly linkedProviderIds: readonly string[];
}

export function AccountLinks({ email, providers, linkedProviderIds }: AccountLinksProps) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const linked = new Set(linkedProviderIds);

  async function linkProvider(provider: SocialProviderChoice) {
    setError(undefined);
    try {
      await linkSocialIdentity(
        provider.providerId,
        `/settings/connected-accounts?linked=${encodeURIComponent(provider.providerId)}`,
      );
    } catch {
      setError(`Wyatt could not link ${provider.name}. Try again.`);
    }
  }

  async function signOut() {
    try {
      await signOutFromWyatt();
      router.replace("/");
      router.refresh();
    } catch {
      setError("Wyatt could not sign out. Try again.");
    }
  }

  return (
    <main className={styles.main}>
      <header>
        <h1>Connected accounts</h1>
        <p>Signed in as {email}</p>
      </header>

      <Link className={styles.onboardingLink} href="/onboarding/organization">
        Continue to organization setup
      </Link>
      <ul className={styles.providerList}>
        {providers.map((provider) => {
          const isLinked = linked.has(provider.providerId);
          return (
            <li className={styles.providerRow} key={provider.providerId}>
              <span>{provider.name} {isLinked ? "connected" : "not connected"}</span>
              {!isLinked && (
                <Button onClick={() => linkProvider(provider)}>Link {provider.name}</Button>
              )}
            </li>
          );
        })}
      </ul>
      {error && <p role="alert">{error}</p>}
      <p className={styles.muted}>A provider identity is linked only when you choose its link action and finish the provider flow.</p>
      <div className={styles.actions}>
        <Button tone="secondary" onClick={signOut}>Sign out</Button>
      </div>
    </main>
  );
}
