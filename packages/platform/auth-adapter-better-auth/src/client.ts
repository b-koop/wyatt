"use client";

import { createAuthClient } from "better-auth/react";

const authClient = createAuthClient();

export async function startSocialSignIn(providerId: string, callbackURL: string, errorCallbackURL: string): Promise<void> {
  const result = await authClient.signIn.social({ provider: providerId, callbackURL, errorCallbackURL });
  if (result.error) throw new Error("Wyatt could not start provider sign-in");
}

export async function linkSocialIdentity(providerId: string, callbackURL: string): Promise<void> {
  const result = await authClient.linkSocial({ provider: providerId, callbackURL });
  if (result.error) throw new Error("The provider identity could not be linked");
}

export async function requestContactEmailChange(newEmail: string, callbackURL = "/onboarding/organization/create"): Promise<void> {
  const result = await authClient.changeEmail({
    newEmail,
    callbackURL,
  });
  if (result.error) throw new Error("Wyatt could not send the contact-email verification message");
}

export async function signOutFromWyatt(callbackURL: string): Promise<void> {
  const result = await authClient.signOut({ callbackURL });
  if (result.error) throw new Error("The Wyatt session could not be ended");
}
