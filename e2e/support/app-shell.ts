import type { Page } from "@playwright/test";

/** Page object for the app shell, plus helpers for reading the vanilla-extract theme tokens. */
export class AppShell {
  constructor(readonly page: Page) {}

  async open(path = "/") {
    await this.page.goto(path);
  }

  heading(name: string) {
    return this.page.getByRole("heading", { level: 1, name });
  }

  signInLink() {
    return this.page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Sign in" });
  }

  homeLink() {
    return this.page.getByRole("link", { name: "Wyatt home" });
  }

  customizationLink() {
    return this.page.getByRole("link", { name: "Customization" });
  }

  exploreProductAreasLink() {
    return this.page.getByRole("link", { name: "Explore product areas" });
  }

  mainNavigationLinks() {
    return this.page.getByRole("navigation", { name: "Main navigation" }).getByRole("link");
  }

  navigationLink(name: string) {
    return this.page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name });
  }

  createWorkspaceLink() {
    return this.page.getByRole("link", { name: "Create a workspace" });
  }

  /** Resolved value of a --wy-* token on <html>, normalised to rgb() by the browser. */
  async token(name: `--wy-${string}`) {
    return this.page.evaluate((n) => {
      const probe = document.createElement("div");
      probe.style.color = `var(${n})`;
      document.body.append(probe);
      const value = getComputedStyle(probe).color;
      probe.remove();
      return value;
    }, name);
  }
}
