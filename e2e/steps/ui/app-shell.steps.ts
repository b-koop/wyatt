import { readdirSync } from "node:fs";
import path from "node:path";
import { expect } from "@playwright/test";
import { Given, Then } from "../../support/fixtures";

const specAreas = () =>
  readdirSync(path.join(process.cwd(), "e2e", "features"), { withFileTypes: true }).filter((d) => d.isDirectory()).length;

// Gherkin matches on text, not keyword: this also serves "When I open the home page".
Given("I open the home page", async ({ appShell }) => {
  await appShell.open("/");
});

Given("I open the tracking page", async ({ appShell }) => {
  await appShell.open("/tracking");
});

Given("my system prefers a dark colour scheme", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
});

Then("I see the {string} heading", async ({ appShell }, name: string) => {
  await expect(appShell.heading(name)).toBeVisible();
});

Then("I see one card for each domain folder in the features", async ({ appShell }) => {
  await expect(appShell.domainCards()).toHaveCount(specAreas());
});

Then("the organization theme sets the accent colour", async ({ appShell }) => {
  expect(await appShell.organizationValue("--wy-color-accent-solid")).toMatch(/^#[0-9a-f]{6}$/i);
});

Then("the {string} button background is the accent colour", async ({ appShell }, name: string) => {
  const accent = await appShell.token("--wy-color-accent-solid");
  await expect(appShell.button(name)).toHaveCSS("background-color", accent);
});

Then("the page uses the dark scheme", async ({ page }) => {
  await expect(page.locator("html")).toHaveAttribute("data-scheme", "dark");
});

Then("the page background is the canvas colour", async ({ appShell, page }) => {
  const canvas = await appShell.token("--wy-color-surface-canvas");
  await expect(page.locator("body")).toHaveCSS("background-color", canvas);
});

Then("I see a link to sign in", async ({ appShell }) => {
  await expect(appShell.signInLink()).toHaveAttribute("href", "/login");
});

Then("I see a link to create a workspace", async ({ appShell }) => {
  await expect(appShell.createWorkspaceLink()).toHaveAttribute("href", "/login?next=%2Fonboarding%2Forganization");
});

Then("I see a link to tracking", async ({ appShell }) => {
  await expect(appShell.trackingLink()).toHaveAttribute("href", "/tracking");
});
