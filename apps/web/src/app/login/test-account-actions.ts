"use server";

import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { TEST_ACCOUNT_COOKIE, testAccounts, testSignInEnabled } from "@/server/test-accounts";

export async function signInWithTestAccount(formData: FormData) {
  if (!testSignInEnabled((await headers()).get("host"))) notFound();
  const account = testAccounts.find(({ id }) => id === formData.get("account"));
  if (!account) notFound();

  (await cookies()).set(TEST_ACCOUNT_COOKIE, account.id, {
    httpOnly: true,
    sameSite: "strict",
    path: "/",
  });
  redirect("/dashboard");
}

export async function signOutOfTestAccount() {
  if (!testSignInEnabled((await headers()).get("host"))) notFound();

  (await cookies()).delete(TEST_ACCOUNT_COOKIE);
  redirect("/login");
}
