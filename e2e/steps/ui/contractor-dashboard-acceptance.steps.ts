import { expect } from "@playwright/test";
import { Given, When, Then } from "../../support/fixtures";

Given("I am signed in as a contractor with an active onboarding engagement at {string}", async ({
  authScenario, contractorDashboardAcceptanceScenario, page,
}, workspaceName: string) => {
  expect(workspaceName).toBe("Harbor Works");
  await authScenario.useMatchingVerifiedEmail();
  await authScenario.signUpWithProvider("development-github");
  const response = await page.request.get("/api/auth/get-session");
  expect(response.ok()).toBe(true);
  const session = await response.json() as { user?: { id?: string; email?: string; emailVerified?: boolean } };
  expect(session.user).toMatchObject({ id: expect.any(String), email: expect.any(String), emailVerified: true });
  await contractorDashboardAcceptanceScenario.provisionLinkedContractor({
    id: session.user!.id!,
    email: session.user!.email!,
  });
});

Given("reviewing my assigned engagement document references is an outstanding task", async ({ contractorDashboardAcceptanceScenario }) => {
  expect(contractorDashboardAcceptanceScenario.documentReferences.length).toBeGreaterThan(0);
});

Given("a different contractor has an outstanding task for their own engagement", async ({ contractorDashboardAcceptanceScenario }) => {
  expect(contractorDashboardAcceptanceScenario.otherContractorDocumentReference)
    .not.toBe(contractorDashboardAcceptanceScenario.documentReferences[0]);
});

When("I open my contractor dashboard", async ({ page, contractorDashboardAcceptanceScenario }) => {
  await page.goto(contractorDashboardAcceptanceScenario.url);
});

Then("my onboarding checklist shows my document review as outstanding", async ({ page }) => {
  const checklist = page.getByRole("region", { name: "My onboarding checklist" });
  await expect(checklist.getByRole("link", { name: "Review engagement documents", exact: true })).toHaveCount(1);
  await expect(checklist.getByText("Outstanding", { exact: true })).toBeVisible();
});

Then("the other contractor's task is absent from my checklist", async ({ page, contractorDashboardAcceptanceScenario }) => {
  const checklist = page.getByRole("region", { name: "My onboarding checklist" });
  await expect(checklist.getByRole("listitem")).toHaveCount(1);
  await expect(checklist).not.toContainText(contractorDashboardAcceptanceScenario.otherContractorDocumentReference);
});

When("I open my document review task", async ({ page }) => {
  await page.getByRole("link", { name: "Review engagement documents", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Engagement document review", exact: true })).toBeVisible();
});

Then("I see my assigned document references and the instructions for reviewing them", async ({ page, contractorDashboardAcceptanceScenario }) => {
  const details = page.locator("#document-review-details");
  await expect(details.getByText(contractorDashboardAcceptanceScenario.instructions, { exact: true })).toBeVisible();
  const references = details.getByRole("list", { name: "Document references" });
  for (const reference of contractorDashboardAcceptanceScenario.documentReferences) {
    await expect(references.getByText(reference, { exact: true })).toBeVisible();
  }
});

Then("opening the task leaves it outstanding", async ({ page }) => {
  await expect(page.locator("#document-review-details").getByText("Status: Outstanding", { exact: true })).toBeVisible();
});
