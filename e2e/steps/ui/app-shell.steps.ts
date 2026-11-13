import { readdirSync } from "node:fs";
import path from "node:path";
import { expect } from "@playwright/test";
import { Given, Then, When } from "../../support/fixtures";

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

When("I use small mobile viewports", async ({ page }) => {
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await expect(page.locator("html")).toHaveJSProperty("scrollWidth", width);
    await expect(page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Tracking" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Customization" })).toBeVisible();
  }
  await page.setViewportSize({ width: 390, height: 844 });
});

When("I follow the link to the public home", async ({ appShell }) => {
  await appShell.publicHomeLink().click();
});

When("I follow the {string} account entry action", async ({ appShell }, name: string) => {
  const link = name === "Sign in" ? appShell.signInLink() : appShell.createWorkspaceLink();
  await link.click();
});

When("I follow the {string} product link", async ({ appShell }, name: string) => {
  const link = name === "Tracking" ? appShell.trackingLink() : appShell.exploreProductAreasLink();
  await link.click();
});

When("I follow the customization link", async ({ appShell }) => {
  await appShell.customizationLink().click();
});

Then("I can reach every main navigation link with the keyboard", async ({ appShell, page }) => {
  const navigationLinks = appShell.mainNavigationLinks();
  await expect(navigationLinks).toHaveCount(3);
  const homeLink = appShell.homeLink();
  const homeBounds = await homeLink.boundingBox();
  expect(homeBounds?.height).toBeGreaterThanOrEqual(44);
  for (const name of ["Tracking", "Customization", "Sign in"]) {
    const link = appShell.navigationLink(name);
    await expect(link).toBeVisible();
    const bounds = await link.boundingBox();
    expect(bounds?.height).toBeGreaterThanOrEqual(44);
  }

  await page.keyboard.press("Tab");
  await expect(homeLink).toBeFocused();
  for (const name of ["Tracking", "Customization", "Sign in"]) {
    await page.keyboard.press("Tab");
    const link = appShell.navigationLink(name);
    await expect(link).toBeFocused();
    await expect(link).toHaveCSS("outline-style", "solid");
  }
});

Then("I see the customization details in the viewport", async ({ page }) => {
  await expect(page).toHaveURL(/#customization$/);
  await expect(page.locator("#customization")).toBeInViewport();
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
