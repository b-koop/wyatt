import { defineConfig, devices } from "@playwright/test";
import { cucumberReporter, defineBddProject } from "playwright-bdd";

const PORT = Number(process.env.PORT ?? 3000);
const baseURL = process.env.BASE_URL ?? `http://localhost:${PORT}`;
const CI = !!process.env.CI;

// Step definitions and fixtures are shared by both projects.
const steps = ["e2e/support/**/*.ts", "e2e/steps/**/*.ts"];

export default defineConfig({
  fullyParallel: true,
  forbidOnly: CI,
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
    // Feature files sit at the top of e2e/features; domain specs sit one folder down.
    // app: top-level files only (app behaviour). Every step must be implemented.
    {
      ...defineBddProject({ name: "app", features: "e2e/features/*.feature", steps }),
      use: { ...devices["Desktop Chrome"] },
    },
    // spec: the domain folders (e2e/features/<domain>/*.feature). Scenarios with unimplemented steps are skipped,
    // so the report doubles as a coverage view while the steps get written.
    {
      ...defineBddProject({
        name: "spec",
        features: "e2e/features/*/**/*.feature",
        steps,
        missingSteps: "skip-scenario",
      }),
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: CI ? "npm run build && npm run start" : "npm run dev",
        url: baseURL,
        reuseExistingServer: !CI,
        timeout: 180_000,
      },
});

