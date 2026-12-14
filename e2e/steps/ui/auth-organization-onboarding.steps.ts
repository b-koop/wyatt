import { expect } from "@playwright/test";
import { Given, When, Then } from "../../support/fixtures";

Given("I have signed up with GitHub or Discord", async ({ authScenario, page, scenarioTitle }) => {
  if (
    scenarioTitle.includes("Verify a contact email before creating an organization")
    || scenarioTitle.includes("Verify a contact email before joining an organization")
  ) {
    await authScenario.useUnverifiedProviderEmail();
  }
  await authScenario.signUpWithProvider("development-discord");
  await expect(page.getByText(/^Signed in as /)).toBeVisible();
  await authScenario.rememberExistingAccount();
});

Given("I do not yet belong to a Wyatt organization", async ({ page, authScenario, contractorInvitationScenario }) => {
  const response = await page.request.get("/api/auth/get-session");
  expect(response.ok()).toBeTruthy();
  const session = await response.json() as { user?: { organizationId?: string } };
  expect(session.user).toBeDefined();
  expect(session.user?.organizationId).toBeUndefined();
  expect(await contractorInvitationScenario.isMemberOfInvitedOrganization(authScenario.getProviderUserId())).toBe(false);
});
Given("I do not have a verified contact email address", async ({ page }) => {
  const response = await page.request.get("/api/auth/get-session");
  expect(response.ok()).toBeTruthy();
  const session = await response.json() as { user?: { emailVerified?: boolean } };
  expect(session.user?.emailVerified).toBe(false);
});

When("I continue from account creation", async ({ page }) => {
  await Promise.all([
    page.waitForURL((url) => url.pathname === "/onboarding/organization"),
    page.getByRole("link", { name: "Continue to organization setup" }).click(),
  ]);
});
When("I try to join an existing organization", async ({ page }) => {
  if (new URL(page.url()).pathname === "/settings/connected-accounts") {
    await page.getByRole("link", { name: "Continue to organization setup" }).click();
  }

  const joinOrganization = page.getByRole("radio", { name: /^Join an existing organization/ });
  await expect(joinOrganization).toBeVisible();
  await joinOrganization.check();
  await expect(joinOrganization).toBeChecked();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page).toHaveURL(/\/onboarding\/organization\/join$/);
});


Then("I can choose to create a new organization or join an existing one", async ({ page }) => {
  const createOrganization = page.getByRole("radio", { name: /^Create a new organization/ });
  const joinOrganization = page.getByRole("radio", { name: /^Join an existing organization/ });

  await expect(createOrganization).toBeVisible();
  await expect(joinOrganization).toBeVisible();
  await createOrganization.check();
  await expect(createOrganization).toBeChecked();
  await joinOrganization.check();
  await expect(joinOrganization).toBeChecked();
});
Given("I have a verified contact email address", async ({ page }) => {
  const response = await page.request.get("/api/auth/get-session");
  expect(response.ok()).toBeTruthy();
  const session = await response.json() as { user?: { email?: string; emailVerified?: boolean } };
  expect(session.user?.email).toBeTruthy();
  expect(session.user?.emailVerified).toBe(true);
});

When("I choose to create a new organization", async ({ page }) => {
  if (new URL(page.url()).pathname === "/settings/connected-accounts") {
    await page.getByRole("link", { name: "Continue to organization setup" }).click();
  }

  const createOrganization = page.getByRole("radio", { name: /^Create a new organization/ });
  await page.getByText("Create a new organization", { exact: true }).click({ timeout: 10_000 });
  await expect(createOrganization).toBeChecked({ timeout: 10_000 });
  await page.getByRole("button", { name: "Continue" }).click({ timeout: 10_000 });
});
Then("Wyatt asks me to provide and verify a contact email address", async ({ page }) => {
  await expect(page.getByRole("heading", { name: "Verify your contact email" })).toBeVisible();
  await expect(page.getByLabel("Contact email address")).toBeVisible();
  await expect(page.getByRole("button", { name: "Send verification email" })).toBeVisible();
});

Then("Wyatt does not create the organization until that email is verified", async ({ page, authScenario }) => {
  const requestOrigin = new URL(page.url()).origin;
  const response = await page.request.post("/api/organization/create", {
    form: { name: "Unverified workspace", primaryOperatingJurisdiction: "Ontario, Canada" },
    headers: { origin: requestOrigin },
    maxRedirects: 0,
  });
  const location = response.headers()["location"];
  if (location) {
    const destination = new URL(location, page.url());
    if (destination.hostname !== new URL(page.url()).hostname) {
      authScenario.rememberWorkspaceHost(destination.host);
    }
  }
  expect(response.status()).toBe(303);
  expect(location).toBeTruthy();
  const destination = new URL(location!, page.url());
  expect(destination.origin).toBe(requestOrigin);
  expect(destination.pathname).toBe("/onboarding/organization/create");
  expect(destination.searchParams.get("error")).toBe("verification-required");
  await expect(page.getByLabel("Workspace name")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Create workspace" })).toHaveCount(0);
});

When("I verify the contact email address", async ({ page, authScenario }) => {
  const email = authScenario.getContactEmailAddress();
  await page.getByLabel("Contact email address").fill(email);
  await page.getByRole("button", { name: "Send verification email" }).click();
  await page.goto(await authScenario.waitForEmailVerificationLink(email));
});

Then("I can continue creating the organization", async ({ page, authScenario }) => {
  const response = await page.request.get("/api/auth/get-session");
  expect(response.ok()).toBe(true);
  expect(await response.json()).toMatchObject({
    user: {
      id: authScenario.getProviderUserId(),
      email: authScenario.getContactEmailAddress(),
      emailVerified: true,
    },
  });
  await expect(page.getByLabel("Workspace name")).toBeVisible();
  await expect(page.getByLabel("Primary operating jurisdiction")).toBeVisible();
  await expect(page.getByRole("button", { name: "Create workspace" })).toBeVisible();
});

Then("the workspace form asks only for a name and primary operating jurisdiction", async ({ page }) => {
  await expect(page.getByLabel("Workspace name")).toBeVisible();
  await expect(page.getByLabel("Primary operating jurisdiction")).toBeVisible();
  await expect(page.getByLabel(/organization type|legal entity|tax|formation document/i)).toHaveCount(0);
});

When('I create a new organization named "Harbor Works" in the primary operating jurisdiction "Ontario, Canada"', async ({ page, authScenario }) => {
  await page.getByLabel("Workspace name").fill("Harbor Works");
  await page.getByLabel("Primary operating jurisdiction").fill("Ontario, Canada");
  const creationResponsePromise = page.waitForResponse((response) =>
    new URL(response.url()).pathname === "/api/organization/create" && response.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Create workspace" }).click();
  const creationResponse = await creationResponsePromise;
  const location = creationResponse.headers().location;
  if (location) authScenario.rememberWorkspaceHost(new URL(location, page.url()).host);
  expect(creationResponse.status()).toBe(303);
  expect(location).toBeTruthy();
});

Then('Wyatt creates a workspace named "Harbor Works" with primary operating jurisdiction "Ontario, Canada"', async ({ page }) => {
  await expect(page.getByRole("heading", { name: "Harbor Works" })).toBeVisible();
  await expect(page.getByText("Ontario, Canada", { exact: true })).toBeVisible();
});

Then("Wyatt assigns the workspace a stable platform-generated host", async ({ page }) => {
  const firstHost = new URL(page.url()).hostname;
  expect(firstHost).toMatch(/^workspace-[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\./i);
  await page.reload();
  expect(new URL(page.url()).hostname).toBe(firstHost);
});

Then("I become its initial administrator", async ({ page }) => {
  await expect(page.getByText("You are the initial administrator.", { exact: true })).toBeVisible();
});

Then("my session is scoped to that organization", async ({ page, authScenario }) => {
  const session = await page.evaluate(async () => {
    const response = await fetch("/api/auth/get-session", { credentials: "include" });
    const payload = await response.json() as { user?: { id?: string } };
    return { ok: response.ok, userId: payload.user?.id };
  });
  expect(session.ok).toBe(true);
  expect(session.userId).toBe(authScenario.getProviderUserId());
  await expect(page.getByText("Workspace: Harbor Works", { exact: true })).toBeVisible();
});

Then("the workspace overview actions have a visible gap", async ({ page }) => {
  const dashboardAction = await page.getByRole("link", { name: "Open dashboard", exact: true }).boundingBox();
  const rolesAction = await page.getByRole("link", { name: "Manage workspace roles", exact: true }).boundingBox();
  expect(dashboardAction).not.toBeNull();
  expect(rolesAction).not.toBeNull();
  expect(rolesAction!.x - (dashboardAction!.x + dashboardAction!.width)).toBeGreaterThanOrEqual(8);
});

When("I open my workspace dashboard", async ({ page }) => {
  await page.getByRole("link", { name: "Open dashboard", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
});

Then("I see the saved jurisdiction on my workspace dashboard", async ({ page }) => {
  await expect(page.getByRole("heading", { name: "Harbor Works", exact: true })).toBeVisible();
  const workspace = page.getByRole("region", { name: "Workspace details" });
  await expect(workspace.getByText("Primary operating jurisdiction: Ontario, Canada", { exact: true })).toBeVisible();
});

When("I open workspace role setup", async ({ page }) => {
  await page.getByRole("link", { name: "Workspace roles", exact: true }).click();
  await expect(page).toHaveURL((url) => url.pathname === "/settings/workspace-roles");
});

Then("I can manage roles for linked workforce accounts", async ({ page }) => {
  await expect(page.getByRole("heading", { name: "Workspace roles" })).toBeVisible();
  await expect(page.getByLabel("Linked workforce account ID")).toBeVisible();
  await expect(page.getByRole("button", { name: "Grant role" })).toBeVisible();
  const roles = page.getByRole("combobox", { name: "Role", exact: true });
  await expect(roles.locator('option[value="line-manager"]')).toHaveText("Line manager");
  await expect(roles.locator('option[value="equipment-reviewer"]')).toHaveText("Equipment reviewer");
  await expect(page.getByText("No roles have been granted.", { exact: true })).toBeVisible();
});
