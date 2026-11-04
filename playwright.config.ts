import { defineConfig, devices } from "@playwright/test";
import { cucumberReporter, defineBddProject } from "playwright-bdd";

const PORT = Number(process.env.PORT ?? 3000);
const baseURL = process.env.BASE_URL ?? `http://localhost:${PORT}`;
const CI = !!process.env.CI;

// UI features use browser steps; domain scenarios are in-process service specs.
const steps = ["e2e/support/**/*.ts", "e2e/steps/ui/**/*.ts"];

const serviceOnly = process.argv.includes("--project=service") || (process.argv.includes("--project") && process.argv.includes("service"));
export default defineConfig({
  fullyParallel: true,
  forbidOnly: true,
  retries: CI ? 2 : 0,
  workers: CI ? 2 : undefined,
  reporter: [
    ["list"],
    ["html", { open: "never" }],
    cucumberReporter("html", { outputFile: "cucumber-report/index.html" }),
  ],
  use: {
    baseURL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      ...defineBddProject({ name: "ui", features: "e2e/features/*.feature", steps, missingSteps: "fail-on-gen", tags: "not @superseded" }),
      use: { ...devices["Desktop Chrome"] },
    },
    {
      ...defineBddProject({ name: "service", features: "e2e/features/*/**/*.feature", steps: ["e2e/support/**/*.ts", "e2e/steps/service/**/*.ts"], missingSteps: "fail-on-gen", tags: "not @superseded" }),
    },
  ],
  webServer: serviceOnly || (process.env.BASE_URL && process.env.PLAYWRIGHT_START_WEB_SERVER !== "true")
    ? undefined
    : {
        command: CI ? "pnpm build && pnpm start" : "pnpm dev",
        url: baseURL,
        reuseExistingServer: !CI,
        timeout: 180_000,
      },
});

