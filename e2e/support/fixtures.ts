import { test as base, createBdd } from "playwright-bdd";
import { AppShell } from "./app-shell";

type Fixtures = {
  appShell: AppShell;
};

export const test = base.extend<Fixtures>({
  appShell: async ({ page }, use) => {
    await use(new AppShell(page));
  },
});

export const { Given, When, Then, Before, After } = createBdd(test);
