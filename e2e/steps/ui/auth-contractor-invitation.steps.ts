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
  expect(await contractorInvitationScenario.isMemberOfInvitedOrganization(authScenario.getProviderUserId())).toBe(true);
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
