import { expect } from "@playwright/test";
import { Given, Then, When } from "../../support/fixtures";

// Gherkin matches on text, not keyword: this also serves "When I open the home page".
Given("I open the home page", async ({ appShell }) => {
  await appShell.open("/");
});

Given("my system prefers a dark colour scheme", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
});

When("I use small mobile viewports", async ({ page }) => {
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await expect(page.locator("html")).toHaveJSProperty("scrollWidth", width);
    await expect(page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Sign in" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Customization" })).toBeVisible();
  }
  await page.setViewportSize({ width: 390, height: 844 });
});

When("I follow the {string} account entry action", async ({ appShell }, name: string) => {
  const link = name === "Sign in" ? appShell.signInLink() : appShell.createWorkspaceLink().first();
  await link.click();
});

When("I follow the Explore product areas link", async ({ appShell, page }) => {
  await Promise.all([
    page.waitForURL((url) => url.pathname === "/products", { waitUntil: "domcontentloaded" }),
    appShell.exploreProductAreasLink().click(),
  ]);
});

When("I follow the customization link", async ({ appShell }) => {
  await appShell.customizationLink().click();
});

Then("I can reach every main navigation link with the keyboard", async ({ appShell, page }) => {
  const navigationLinks = appShell.mainNavigationLinks();
  await expect(navigationLinks).toHaveCount(2);
  const homeLink = appShell.homeLink();
  const homeBounds = await homeLink.boundingBox();
  expect(homeBounds?.height).toBeGreaterThanOrEqual(44);
  for (const name of ["Customization", "Sign in"]) {
    const link = appShell.navigationLink(name);
    await expect(link).toBeVisible();
    const bounds = await link.boundingBox();
    expect(bounds?.height).toBeGreaterThanOrEqual(44);
  }

  await page.keyboard.press("Tab");
  await expect(homeLink).toBeFocused();
  for (const name of ["Customization", "Sign in"]) {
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

Then("the create workspace action background is the accent colour", async ({ appShell }) => {
  const accent = await appShell.token("--wy-color-accent-solid");
  await expect(appShell.createWorkspaceLink()).toHaveCSS("background-color", accent);
});

Then("the workspace onboarding destination is preserved", async ({ page }) => {
  await expect(page).toHaveURL((url) => url.pathname === "/login" && url.searchParams.get("next") === "/onboarding/organization");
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

Then("the internal tracking catalog is absent from the public home", async ({ page }) => {
  await expect(page.locator('a[href="/tracking"]')).toHaveCount(0);
});
