"use client";

import { useState, type FormEvent } from "react";
import { requestContactEmailChange } from "@wyatt/auth-adapter-better-auth/client";
import * as styles from "./organization-choice.css";

export function ContactEmailVerificationForm({ callbackURL }: { readonly callbackURL?: string }) {
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [failed, setFailed] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (pending) return;

    const email = new FormData(event.currentTarget).get("contactEmail");
    if (typeof email !== "string") return;

    setPending(true);
    setSent(false);
    setFailed(false);
    try {
      await requestContactEmailChange(email, callbackURL);
      setSent(true);
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <form className={styles.form} onSubmit={submit}>
        <label className={styles.field}>
          <span>Contact email address</span>
          <input className={styles.input} name="contactEmail" type="email" autoComplete="email" required />
        </label>
        <button className={styles.submit} type="submit" disabled={pending}>
          {pending ? "Sending verification email…" : "Send verification email"}
        </button>
      </form>
      {sent ? <p role="status">Check your inbox for a verification link.</p> : null}
      {failed ? <p className={styles.error} role="alert">Wyatt could not send the verification email. Check the address and try again.</p> : null}
    </>
  );
}
