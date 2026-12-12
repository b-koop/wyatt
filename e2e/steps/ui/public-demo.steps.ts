import { expect } from "@playwright/test";
import { When, Then } from "../../support/fixtures";

When("I open the public demo", async ({ page }) => {
  await page.getByRole("link", { name: "Try the demo" }).click();
  await expect(page).toHaveURL(/\/demo$/);
});

Then("I see the example workspace at a mobile width", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await expect(page.getByText("Fictional workspace")).toBeVisible();
  await expect(page.locator("html")).toHaveJSProperty("scrollWidth", 320);
});

When("I submit and approve the sample time-off request", async ({ page }) => {
  await page.getByRole("button", { name: "Submit sample request" }).click();
  await expect(page.getByRole("status")).toHaveText("Awaiting review");
  await page.getByRole("button", { name: "Switch to manager view" }).click();
  await page.getByRole("button", { name: "Approve sample request" }).click();
});

Then("the employee sees the approval", async ({ page }) => {
  await page.getByRole("button", { name: "See what Sam sees" }).click();
  await expect(page.getByRole("heading", { name: "Your time-off request" })).toBeVisible();
  await expect(page.getByRole("status")).toHaveText("Approved");
});

Then("I can explore the other demo roles and restart", async ({ page }) => {
  for (const [role, heading] of [
    ["HR reviewer", "New starter paperwork"],
    ["Equipment reviewer", "Two laptops for Field Services"],
    ["Contractor", "Review your engagement documents"],
  ]) {
    await page.getByRole("button", { name: role, exact: true }).click();
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
  }
  await page.getByRole("button", { name: "Restart demo" }).click();
  await expect(page.getByRole("status")).toHaveText("Not submitted");
  await expect(page.getByRole("button", { name: "Submit sample request" })).toBeVisible();
});
