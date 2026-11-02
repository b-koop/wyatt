"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import * as styles from "./organization-choice.css";

interface OrganizationChoiceProps {
  readonly email: string;
}

export function OrganizationChoice({ email }: OrganizationChoiceProps) {
  const [selection, setSelection] = useState<"create" | "join" | undefined>(undefined);
  const router = useRouter();

  return (
    <main className={styles.main}>
      <header>
        <h1>Choose how to continue</h1>
        <p className={styles.muted}>Signed in as {email}</p>
      </header>
      <fieldset className={styles.choices}>
        <legend className={styles.legend}>Choose your organization path</legend>
        <label className={styles.choice}>
          <input
            className={styles.radio}
            type="radio"
            name="organization-path"
            value="create"
            checked={selection === "create"}
            onChange={() => setSelection("create")}
          />
          <span>
            <strong>Create a new organization</strong>
            <br />
            <small>You will become its initial administrator.</small>
          </span>
        </label>
        <label className={styles.choice}>
          <input
            className={styles.radio}
            type="radio"
            name="organization-path"
            value="join"
            checked={selection === "join"}
            onChange={() => setSelection("join")}
          />
          <span>
            <strong>Join an existing organization</strong>
            <br />
            <small>Joining requires an invitation or administrator approval.</small>
          </span>
        </label>
      </fieldset>
      {selection === "create" ? (
        <button
          className={styles.continueButton}
          type="button"
          onClick={() => router.push("/onboarding/organization/create")}
        >
          Continue
        </button>
      ) : null}
    </main>
  );
}
