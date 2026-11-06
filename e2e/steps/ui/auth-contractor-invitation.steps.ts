import { expect } from "@playwright/test";
import { Given, When, Then } from "../../support/fixtures";

Given("a pre-approved organization has invited the verified email of my provider account", async ({ authScenario, contractorInvitationScenario }) => {
  await authScenario.useMatchingVerifiedEmail();
  await contractorInvitationScenario.createPreApprovedOrganization();
  await contractorInvitationScenario.createUnrelatedOrganization();
  contractorInvitationScenario.setCurrentTime(new Date());
  await contractorInvitationScenario.recordBusinessIdentity();
  await contractorInvitationScenario.configureExpiry(30);
  await contractorInvitationScenario.issueInvitation("Riley Morgan", authScenario.getMatchingVerifiedProviderEmail());
});

Given("a pre-approved organization has invited a specific contractor email", async ({ authScenario, contractorInvitationScenario }) => {
  await contractorInvitationScenario.createPreApprovedOrganization();
  await contractorInvitationScenario.createUnrelatedOrganization();
  contractorInvitationScenario.setCurrentTime(new Date());
  await contractorInvitationScenario.recordBusinessIdentity();
  await contractorInvitationScenario.configureExpiry(30);
  await contractorInvitationScenario.issueInvitation("Riley Morgan", authScenario.getContactEmailAddress());
});

Given("I authenticate with a provider that supplies no verified email", async ({ authScenario, page }) => {
  await authScenario.useUnverifiedProviderEmail();
  await authScenario.signIn("development-github");
  await authScenario.rememberExistingAccount();
  const response = await page.request.get("/api/auth/get-session");
  const session = await response.json() as { user?: { emailVerified?: boolean } };
  expect(response.ok()).toBeTruthy();
  expect(session.user?.emailVerified).toBe(false);
});

When("I continue from the contractor invitation", async ({ page, contractorInvitationScenario }) => {
  const link = await contractorInvitationScenario.getInvitationLink();
  if (!link) throw new Error("The contractor invitation email did not include a link");
  await contractorInvitationScenario.startMembershipWorker();
  await page.goto(link);
});

Then("Wyatt asks me to provide and verify the invitation email as my contact email", async ({ page }) => {
  await expect(page.getByRole("heading", { name: "Verify your invitation email" })).toBeVisible();
  await expect(page.getByText("Enter the email address that received your contractor invitation. Wyatt will grant organization access only after you verify it.")).toBeVisible();
  const emailField = page.getByLabel("Contact email address");
  await expect(emailField).toBeVisible();
  await expect(emailField).toHaveValue("");
  await expect(page.getByRole("button", { name: "Send verification email" })).toBeVisible();
});

Then("Wyatt does not associate my account with the organization until that email is verified", async ({ authScenario, contractorInvitationScenario }) => {
  expect(await contractorInvitationScenario.isMemberOfInvitedOrganization(authScenario.getProviderUserId())).toBe(false);
  expect(await contractorInvitationScenario.readPendingInvitation()).toMatchObject({ status: "pending" });
});

When("I verify the invitation email as my contact email", async ({ page, authScenario, contractorInvitationScenario }) => {
  const email = authScenario.getContactEmailAddress();
  await page.getByLabel("Contact email address").fill(email);
  await page.getByRole("button", { name: "Send verification email" }).click();
  expect(await contractorInvitationScenario.isMemberOfInvitedOrganization(authScenario.getProviderUserId())).toBe(false);
  expect(await contractorInvitationScenario.readPendingInvitation()).toMatchObject({ status: "pending" });
  await page.goto(await authScenario.waitForEmailVerificationLink(email, "Verify your Wyatt contact email"));
});
Then("I can continue with the invitation process", async ({ authScenario, contractorInvitationScenario, page }) => {
  await expect(page).toHaveURL(/\/onboarding\/organization\/join$/);
  await expect(page.getByRole("heading", { name: "Continue with an invitation" })).toBeVisible();
  await expect(page.getByText(/A valid invitation is required to join an organization/)).toBeVisible();
  await expect(page.getByText(/Open the contractor invitation link sent by the organization to continue/)).toBeVisible();
  expect(await contractorInvitationScenario.isMemberOfInvitedOrganization(authScenario.getProviderUserId())).toBe(false);
  expect(await contractorInvitationScenario.readPendingInvitation()).toMatchObject({ status: "pending" });
});


When("I open the contractor invitation link", async ({ page, contractorInvitationScenario }) => {
  const link = await contractorInvitationScenario.getInvitationLink();
  if (!link) throw new Error("The contractor invitation email did not include a link");
  const invitationURL = new URL(link);
  const applicationURL = new URL(process.env.BETTER_AUTH_URL ?? "http://localhost:3000");
  expect(invitationURL.protocol).toBe(applicationURL.protocol);
  expect(invitationURL.port).toBe(applicationURL.port);
  expect(invitationURL.host).toBe(new URL(contractorInvitationScenario.getInvitedWorkspaceURL()).host);
  await contractorInvitationScenario.startMembershipWorker();
  await page.goto(invitationURL.toString());
});

Then("I am asked to authenticate with a configured provider", async ({ page, contractorInvitationScenario }) => {
  await expect(page).toHaveURL(contractorInvitationScenario.getInvitedWorkspaceURL("/login"));
  await expect(page.getByRole("button", { name: "Sign up with GitHub" })).toBeVisible();
});

When("I authenticate with that provider", async ({ authScenario }) => {
  await authScenario.authenticateWithProviderFromCurrentWorkspace();
});

Then("Wyatt authenticates or links my account according to the account-linking rules", async ({ page, authScenario }) => {
  const response = await page.request.get("/api/auth/get-session");
  expect(response.ok()).toBeTruthy();
  const session = await response.json() as { user?: { id?: string; email?: string; emailVerified?: boolean } };
  expect(session.user).toMatchObject({
    id: authScenario.getProviderUserId(),
    email: authScenario.getMatchingVerifiedProviderEmail(),
    emailVerified: true,
  });
});

Then("Wyatt associates my account with the organization authorized by the invitation", async ({ authScenario, contractorInvitationScenario }) => {
  await expect.poll(
    async () => contractorInvitationScenario.isMemberOfInvitedOrganization(authScenario.getProviderUserId()),
    { timeout: 10_000 },
  ).toBe(true);
});

Then("Wyatt grants me access only to that organization", async ({ page, authScenario, contractorInvitationScenario }) => {
  const principalId = authScenario.getProviderUserId();
  expect(await contractorInvitationScenario.isMemberOfUnrelatedOrganization(principalId)).toBe(false);
  await page.goto(contractorInvitationScenario.getUnrelatedWorkspaceURL("/onboarding/contractor"));
  await expect(page.getByRole("heading", { name: "Contractor onboarding" })).toHaveCount(0);
  await page.goto(contractorInvitationScenario.getInvitedWorkspaceURL("/onboarding/contractor"));
});

Then("Wyatt takes me to the contractor onboarding entry point for that organization", async ({ page, contractorInvitationScenario }) => {
  await expect(page).toHaveURL(contractorInvitationScenario.getInvitedWorkspaceURL("/onboarding/contractor"));
  await expect(page.getByRole("heading", { name: "Contractor onboarding" })).toBeVisible();
});

Then("Wyatt does not ask me to create or choose another organization", async ({ page }) => {
  await expect(page.getByRole("heading", { name: "Create a Wyatt account" })).toHaveCount(0);
  await expect(page.getByRole("radio", { name: /create a new organization|join an existing organization/i })).toHaveCount(0);
});
Then("my session is scoped to the invited organization", async ({ authScenario, page, contractorInvitationScenario }) => {
  const session = await page.evaluate(async () => {
    const response = await fetch("/api/auth/get-session", { credentials: "include" });
    const payload = await response.json() as { user?: { id?: string } };
    return { ok: response.ok, userId: payload.user?.id };
  });
  expect(session.ok).toBe(true);
  expect(session.userId).toBe(authScenario.getProviderUserId());
  await expect(page).toHaveURL(contractorInvitationScenario.getInvitedWorkspaceURL("/onboarding/contractor"));
});
Given("I have a valid contractor onboarding invitation addressed to one email", async ({ authScenario, contractorInvitationScenario }) => {
  await contractorInvitationScenario.createPreApprovedOrganization();
  contractorInvitationScenario.setCurrentTime(new Date());
  await contractorInvitationScenario.recordBusinessIdentity();
  await contractorInvitationScenario.configureExpiry(30);
  await contractorInvitationScenario.issueInvitation("Riley Morgan", authScenario.getContactEmailAddress());
});

Given("I authenticate with a Wyatt account whose verified contact email is different", async ({ authScenario, page }) => {
  await authScenario.useDifferentVerifiedEmail();
  await authScenario.signIn("development-discord");
  await authScenario.rememberExistingAccount();
  expect(authScenario.getExistingAccountEmail()).not.toBe(authScenario.getContactEmailAddress());
  const response = await page.request.get("/api/auth/get-session");
  const session = await response.json() as { user?: { email?: string; emailVerified?: boolean } };
  expect(response.ok()).toBeTruthy();
  expect(session.user).toMatchObject({ email: authScenario.getExistingAccountEmail(), emailVerified: true });
});

When("I try to redeem the invitation", async ({ page, contractorInvitationScenario }) => {
  const link = await contractorInvitationScenario.getInvitationLink();
  if (!link) throw new Error("The contractor invitation email did not include a link");
  await contractorInvitationScenario.startMembershipWorker();
  await page.goto(link);
});

Then("Wyatt does not associate my account with the invited organization", async ({ authScenario, contractorInvitationScenario }) => {
  expect(await contractorInvitationScenario.isMemberOfInvitedOrganization(authScenario.getProviderUserId())).toBe(false);
  expect(await contractorInvitationScenario.readPendingInvitation()).toMatchObject({ status: "pending" });
});

Then("Wyatt does not grant me access to the organization's contractor onboarding", async ({ page, contractorInvitationScenario }) => {
  const accessPage = await page.context().newPage();
  try {
    await accessPage.goto(contractorInvitationScenario.getInvitedWorkspaceURL("/onboarding/contractor"));
    await expect(accessPage.getByRole("heading", { name: "Contractor onboarding" })).toHaveCount(0);
  } finally {
    await accessPage.close();
  }
});

Then("Wyatt explains that the verified contact email must match the invitation address", async ({ page }) => {
  await expect(page.getByText("Your verified contact email must match the invitation email. Verify that address below to continue.")).toBeVisible();
});

Then("I can retry after verifying the invitation address as my contact email", async ({ page, authScenario, contractorInvitationScenario }) => {
  await expect(page.getByRole("heading", { name: "Verify your invitation email" })).toBeVisible();
  const email = authScenario.getContactEmailAddress();
  await page.getByLabel("Contact email address").fill(email);
  await page.getByRole("button", { name: "Send verification email" }).click();
  expect(await contractorInvitationScenario.isMemberOfInvitedOrganization(authScenario.getProviderUserId())).toBe(false);
  expect(await contractorInvitationScenario.readPendingInvitation()).toMatchObject({ status: "pending" });
  await page.goto(await authScenario.waitForEmailVerificationLink(email, "Verify your Wyatt contact email"));
  const response = await page.request.get(contractorInvitationScenario.getInvitedWorkspaceURL("/api/auth/get-session"));
  const session = await response.json() as { user?: { id?: string; email?: string; emailVerified?: boolean } };
  expect(response.ok()).toBeTruthy();
  expect(session.user).toMatchObject({ id: authScenario.getProviderUserId(), email, emailVerified: true });
  await expect.poll(
    async () => contractorInvitationScenario.isMemberOfInvitedOrganization(authScenario.getProviderUserId()),
    { timeout: 10_000 },
  ).toBe(true);
  await page.goto(contractorInvitationScenario.getInvitedWorkspaceURL("/onboarding/contractor"));
  await expect(page.getByRole("heading", { name: "Contractor onboarding" })).toBeVisible();
});
