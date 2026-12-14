import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";
import { Given, When, Then } from "../../support/fixtures";

const localOAuthResponseStatuses = new WeakMap<Page, number[]>();

Given("I am signed in to my existing Wyatt account", async ({ authScenario }) => {
  await authScenario.signIn("development-github");
  await authScenario.rememberExistingAccount();
});

When("I start linking an unlinked GitHub or Discord identity", async ({ authScenario, page }) => {
  await expect(page.getByText("Discord not connected")).toBeVisible();
  await authScenario.startLinkingDiscord();
});

When("the provider does not return the same verified email as my Wyatt account", async ({ authScenario }) => {
  await authScenario.waitForDiscordLink();
});

Then("Wyatt links the provider identity only after I complete the explicit linking flow", async ({ page }) => {
  await expect(page.getByText("Discord connected")).toBeVisible();
});

Then("the provider identity authenticates as my existing Wyatt account", async ({ page, authScenario }) => {
  const existingEmail = await authScenario.signInWithLinkedDiscord();
  await expect(page.getByText(`Signed in as ${existingEmail}`)).toBeVisible();
});

Given("I already have a Wyatt account with a verified email address", async ({ authScenario }) => {
  await authScenario.useMatchingVerifiedEmail();
  await authScenario.signIn("development-github");
  await authScenario.rememberExistingAccount();
});

When("I sign in with an unlinked GitHub or Discord identity", async ({ authScenario }) => {
  await authScenario.signOut();
  await authScenario.beginSignIn("development-discord");
});

When("the provider returns that same email address as verified", async ({ authScenario }) => {
  await authScenario.completeSignIn();
});

Then("Wyatt links the provider identity to my existing account", async ({ page }) => {
  await expect(page.getByText("Discord connected")).toBeVisible();
});

Then("I receive a session for that existing account", async ({ page, authScenario }) => {
  await expect(page.getByText(`Signed in as ${authScenario.getExistingAccountEmail()}`)).toBeVisible();
});

Given("I do not already have a Wyatt account for this provider identity", async ({ authScenario, page }) => {
  await authScenario.useDifferentVerifiedEmail();
  await authScenario.signIn("development-github");
  await authScenario.rememberExistingAccount();
  await expect(page.getByText("Discord not connected")).toBeVisible();
  await authScenario.signOut();
});

Given("the provider email does not match an existing Wyatt account as verified", async ({ authScenario }) => {
  await authScenario.useDifferentVerifiedEmail();
});

When("I choose to sign up with GitHub or Discord", async ({ page }) => {
  await page.goto("/login");
  const discordSignUp = page.getByRole("button", { name: "Sign up with Discord" });
  await expect(discordSignUp).toBeVisible();
  const returnedToAccountSettings = page.waitForURL((url) => url.pathname === "/settings/connected-accounts");
  await discordSignUp.click();
  await returnedToAccountSettings;
});

Then("Wyatt creates an account for my provider identity", async ({ page, authScenario }) => {
  const signedIn = page.getByText(/^Signed in as /);
  await expect(signedIn).toBeVisible();
  const identity = (await signedIn.textContent())?.match(/^Signed in as (.+)$/);
  const email = identity?.[1];
  expect(email).toBeTruthy();
  expect(email).not.toBe(authScenario.getExistingAccountEmail());
  const response = await page.request.get("/api/auth/get-session");
  expect(response.ok()).toBe(true);
  const session = await response.json() as { user?: { id?: string; email?: string } };
  expect(session.user).toMatchObject({ id: expect.any(String), email });
  expect(session.user?.id).not.toBe(authScenario.getProviderUserId());
  await expect(page.getByText("Discord connected")).toBeVisible();
});
Given("I am not signed in", async ({ page }) => {
  await page.context().clearCookies();
  await mockAuthenticationEndpoints(page);
});

Given("I am on the login page and sign-up cannot be started", async ({ page }) => {
  await page.context().clearCookies();
  await mockAuthenticationEndpoints(page);
  await page.goto("/login");
  await expect(page.getByRole("button", { name: "Sign up with GitHub" })).toBeVisible();
});

async function mockAuthenticationEndpoints(page: Page): Promise<void> {
  await page.route("**/api/auth/**", (route) =>
    route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ error: "Authentication is disabled in UI-only E2E tests" }),
    }),
  );
}

When("I try to sign up with GitHub", async ({ page }) => {
  await page.getByRole("button", { name: "Sign up with GitHub" }).click();
});

Then("I see a retryable sign-up error", async ({ page }) => {
  await expect(page.locator("p[role='alert']")).toHaveText("Wyatt could not start sign-up with GitHub. Try again.");
});

Then("I can try signing up with GitHub again", async ({ page }) => {
  await expect(page.getByRole("button", { name: "Sign up with GitHub" })).toBeEnabled();
});

Given("development OAuth is enabled for this Wyatt deployment", async () => {
  expect(process.env.WYATT_AUTH_DEV_PROVIDER).toBe("true");
});

When("I submit forged requests to the local OAuth endpoints", async ({ page, baseURL }) => {
  const origin = new URL(baseURL ?? "http://localhost:3000").origin;
  const authorizeURL = new URL("/api/dev-oauth/authorize", origin);
  authorizeURL.search = new URLSearchParams({
    client_id: "wyatt-dev-github",
    redirect_uri: `${origin}/api/auth/callback/development-github`,
    response_type: "code",
    state: "forged-state",
    code_challenge: "forged-challenge",
    code_challenge_method: "plain",
  }).toString();
  const authorizeResponse = await page.request.get(authorizeURL.toString(), {
    headers: { cookie: "wyatt-dev-persona=11111111-1111-4111-8111-111111111111" },
  });
  const tokenResponse = await page.request.post(new URL("/api/dev-oauth/token", origin).toString(), {
    form: {
      grant_type: "authorization_code",
      code: "forged-code",
      redirect_uri: `${origin}/api/auth/callback/development-github`,
      code_verifier: "forged-challenge",
      client_id: "wyatt-dev-github",
      client_secret: "local-only-github-secret",
    },
  });
  const userinfoResponse = await page.request.get(new URL("/api/dev-oauth/userinfo", origin).toString(), {
    headers: { authorization: "Bearer forged-token" },
  });
  localOAuthResponseStatuses.set(page, [
    authorizeResponse.status(),
    tokenResponse.status(),
    userinfoResponse.status(),
  ]);
});

Then("each local OAuth endpoint responds with not found", async ({ page }) => {
  expect(localOAuthResponseStatuses.get(page)).toEqual([404, 404, 404]);
});

Given("I am signed out using local development authentication", async ({ page }) => {
  await page.context().clearCookies();
});
Given("a sign-in provider is not configured for this Wyatt deployment", async () => {
  expect(process.env.WYATT_AUTH_DEV_PROVIDER).toBe("true");
});

When("I open the login route", async ({ page }) => {
  await page.goto("/login");
});

Then("that provider is not offered as an available sign-in choice", async ({ page }) => {
  await expect(page.getByRole("button", { name: "Sign up with GitHub" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign up with Discord" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign up with Google" })).toHaveCount(0);
});

When("I visit the Wyatt login page", async ({ page }) => {
  await page.goto("/login");
});

Given("I have no active Wyatt session", async ({ page }) => {
  await page.context().clearCookies();
  const response = await page.request.get("/api/auth/get-session");
  expect(response.ok()).toBe(true);
  expect(await response.json()).toBeNull();
});

Then("I see an option to use the local development test account", async ({ page }) => {
  await expect(page.getByRole("button", { name: "Use local test account" })).toBeVisible();
});

When("I choose the local development test account", async ({ page }) => {
  const signedIn = page.waitForURL((url) => url.pathname === "/settings/connected-accounts");
  await page.getByRole("button", { name: "Use local test account" }).click();
  await signedIn;
});

Then("I am signed in as Wyatt's local development test account", async ({ page }) => {
  await expect(page.getByText("Signed in as local-test-account@wyatt.test")).toBeVisible();
  const response = await page.request.get("/api/auth/get-session");
  expect(response.ok()).toBe(true);
  expect(await response.json()).toMatchObject({
    user: { email: "local-test-account@wyatt.test", emailVerified: true },
  });
});

Then("I see an option to use the small-business administrator test account", async ({ page }) => {
  await expect(page.getByRole("button", { name: "Use small-business test account" })).toBeVisible();
});

When("I choose the small-business administrator test account", async ({ page }) => {
  const signedIn = page.waitForURL((url) => url.pathname === "/settings/connected-accounts");
  await page.getByRole("button", { name: "Use small-business test account" }).click();
  await signedIn;
});

Then("I am signed in as the small-business administrator test account", async ({ page }) => {
  await expect(page.getByText("Signed in as small-business-admin@wyatt.test")).toBeVisible();
});

Then("I see an option to use the contractor test account", async ({ page }) => {
  await expect(page.getByRole("button", { name: "Use contractor test account" })).toBeVisible();
});

When("I choose the contractor test account", async ({ page }) => {
  const signedIn = page.waitForURL((url) => url.pathname === "/settings/connected-accounts");
  await page.getByRole("button", { name: "Use contractor test account" }).click();
  await signedIn;
});

Then("I am signed in as the contractor test account", async ({ page }) => {
  await expect(page.getByText("Signed in as contractor@wyatt.test")).toBeVisible();
});
Then("I see the available sign-in providers", async ({ page }) => {
  await expect(page.getByRole("heading", { name: "Create a Wyatt account" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign up with GitHub" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign up with Discord" })).toBeVisible();
});

Then("I can choose GitHub or Discord", async ({ page }) => {
  await expect(page.getByRole("button", { name: "Sign up with GitHub" })).toBeEnabled();
  await expect(page.getByRole("button", { name: "Sign up with Discord" })).toBeEnabled();
});
Given("I am viewing the login route", async ({ page }) => {
  await page.context().clearCookies();
  await page.goto("/login");
  await expect(page.getByRole("button", { name: "Sign up with GitHub" })).toBeVisible();
});

When("I choose a configured sign-in provider", async ({ authScenario }) => {
  await authScenario.signUpWithProvider("development-github");
});

Then("I am redirected to that provider to authenticate", async ({ page, authScenario }) => {
  const authorizationURL = new URL(authScenario.getProviderAuthorizationURL());
  expect(authorizationURL.pathname).toBe("/api/dev-oauth/authorize");
  expect(authorizationURL.searchParams.get("client_id")).toBe("wyatt-dev-github");
  await expect(page).toHaveURL(/\/settings\/connected-accounts$/);
});

Then("Wyatt does not receive my provider password", async ({ page, authScenario }) => {
  expect(authScenario.getProviderSignUpRequestBodies().some((body) => /\bpassword\b/i.test(body))).toBe(false);
  await expect(page.getByLabel(/password/i)).toHaveCount(0);
});
Given("I started sign-in with a configured provider", async ({ authScenario }) => {
  await authScenario.prepareWorkspaceSignIn();
});

When("the provider confirms my identity and returns me to Wyatt", async ({ authScenario }) => {
  await authScenario.confirmWorkspaceSignIn();
});

Then("Wyatt creates or authenticates my provider account", async ({ page, authScenario }) => {
  const response = await page.request.get("/api/auth/get-session");
  expect(response.ok()).toBeTruthy();
  const session = await response.json() as { user?: { id?: string } };
  expect(session.user?.id).toBe(authScenario.getProviderUserId());
});

Then("Wyatt grants organization-scoped access only after matching my account to the organization resolved for this host", async ({ page, authScenario }) => {
  expect(new URL(page.url()).host).toBe(new URL(authScenario.getWorkspaceURL()).host);
  await expect(page.getByText("You are the initial administrator.", { exact: true })).toBeVisible();
});

Then("I continue to the intended destination or the onboarding step required by my account state", async ({ page, authScenario }) => {
  await expect(page).toHaveURL(authScenario.getWorkspaceURL());
});
Given("I started sign-in from an organization-specific Wyatt host", async ({ authScenario }) => {
  await authScenario.prepareCrossOrganizationSignIn();
});

When("the returned identity is bound to a different organization", async ({ authScenario }) => {
  await authScenario.confirmWorkspaceSignIn();
});

Then("Wyatt rejects the session for this host", async ({ page, authScenario }) => {
  await expect(page).toHaveURL(authScenario.getWorkspaceURL());
  await expect(page.getByText("You are the initial administrator.", { exact: true })).toHaveCount(0);
});

Then("I see a sign-in error that does not disclose another organization's information", async ({ page }) => {
  await expect(page.locator("p[role='alert']")).toHaveText(
    "Wyatt could not verify access to this workspace. Sign in with an authorized account to continue.",
  );
  await expect(page.locator("body")).not.toContainText("Auth Flow Workspace");
});

Given("I started a sign-in attempt with a configured provider", async ({ authScenario }) => {
  await authScenario.beginSignIn("development-github");
});

When("I decline authorization or cancel the provider flow", async ({ authScenario }) => {
  await authScenario.returnProviderError("access_denied", "Authorization was cancelled");
});

When("the provider returns an error or the callback cannot be validated", async ({ authScenario }) => {
  await authScenario.returnProviderError("server_error", "provider-secret-token=do-not-display");
});

Then("I do not gain a signed-in session", async ({ authScenario }) => {
  expect(await authScenario.hasSignedInSession()).toBe(false);
});

Then("I see a clear way to try again", async ({ page }) => {
  await expect(page.locator("p[role='alert']")).toHaveText("Sign-in was cancelled. Choose a provider to try again.");
  await expect(page.getByRole("button", { name: "Sign up with GitHub" })).toBeVisible();
});
Then("I see a recoverable sign-in error without secrets or provider tokens", async ({ page }) => {
  await expect(page.locator("p[role='alert']")).toHaveText("Sign-in could not be completed. Choose a provider to try again.");
  await expect(page.getByRole("button", { name: "Sign up with GitHub" })).toBeVisible();
  await expect(page.locator("body")).not.toContainText("provider-secret-token");
});

When("I sign out from connected accounts", async ({ page }) => {
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
});

Then("the public home is visible and my session is cleared", async ({ page }) => {
  await expect(page).toHaveURL((url) => url.pathname === "/");
  await expect(page.getByRole("heading", { name: "A clearer home for people operations." })).toBeVisible();
  const response = await page.request.get("/api/auth/get-session");
  expect(response.ok()).toBe(true);
  expect(await response.json()).toBeNull();
});
