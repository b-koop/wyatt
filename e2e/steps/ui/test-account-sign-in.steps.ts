import { expect } from "@playwright/test";
import { Then, When } from "../../support/fixtures";

When("I choose the {string} test account", async ({ page }, role: string) => {
  const accounts = page.getByRole("region", { name: "Test accounts" });
  await accounts.getByRole("button", { name: role, exact: true }).click();
  await expect(page).toHaveURL("/dashboard");
});

When("I reload the app", async ({ page }) => {
  await page.reload();
});

Then("I am signed in as {string} with the {string} role", async ({ page }, email: string, role: string) => {
  const session = page.getByRole("region", { name: "Test session" });
  await expect(session.getByText(`Signed in as ${email}`, { exact: true })).toBeVisible();
  await expect(session.getByText(`Role: ${role}`, { exact: true })).toBeVisible();
});

When("I sign out of the test account", async ({ page }) => {
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page).toHaveURL("/login");
});

When("I open the dashboard", async ({ page }) => {
  await page.goto("/dashboard");
});

Then("the internal tracking catalog is absent from my dashboard", async ({ page }) => {
  await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(0);
});
