import { expect } from "@playwright/test";
import { Given, When, Then } from "../../support/fixtures";

Given("a verified provider account is linked to an employee profile with paid time-off access", async ({
  authScenario, dashboardAcceptanceScenario, page,
}) => {
  await dashboardAcceptanceScenario.signIn(page, authScenario);
});

When("I open my linked employee dashboard", async ({ page, dashboardAcceptanceScenario }) => {
  await dashboardAcceptanceScenario.open(page);
});

Then("I see the live employee dashboard", async ({ page, dashboardAcceptanceScenario }) => {
  await expect(page.getByRole("heading", { name: "My dashboard", exact: true })).toBeVisible();
  expect(new URL(page.url()).host).toBe(new URL(dashboardAcceptanceScenario.url).host);
  await expect(page.getByRole("heading", { name: "My work profile", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "My time off", exact: true })).toBeVisible();
  await expect(page.getByText("You have no time-off requests.", { exact: true })).toBeVisible();
  await expect(page.getByText("Sample data", { exact: true })).toHaveCount(0);
});

Then("I can request time off using the {string} policy", async ({ page }, policy: string) => {
  const policyPicker = page.getByRole("region", { name: "My time off" }).getByRole("combobox", { name: "Time-off policy" });
  await expect(policyPicker.locator("option", { hasText: policy })).toHaveCount(1);
  await policyPicker.selectOption(policy);
});

When("I submit a paid time-off request for April 12 and 13, 2027", async ({ page }) => {
  const timeOff = page.getByRole("region", { name: "My time off" });
  await timeOff.getByLabel("Start date").fill("2027-04-12");
  await timeOff.getByLabel("End date").fill("2027-04-13");
  await timeOff.getByRole("button", { name: "Submit request", exact: true }).click();
});

Then("I see confirmation that my request was submitted for review", async ({ page }) => {
  await expect(page.getByRole("status")).toHaveText("Your time-off request was submitted.");
});

When("I return to my dashboard", async ({ page }) => {
  await page.reload();
});

Then("my requests show April 12 and 13, 2027, with review pending", async ({ page }) => {
  const requests = page.getByRole("list", { name: "My time-off requests" });
  const request = requests.getByRole("listitem");
  await expect(request).toHaveCount(1);
  await expect(request.getByText("paid-time-off", { exact: true })).toBeVisible();
  await expect(request.getByText("2027-04-12", { exact: true })).toBeVisible();
  await expect(request.getByText("2027-04-13", { exact: true })).toBeVisible();
  await expect(request.getByText("Pending review", { exact: true })).toBeVisible();
});
