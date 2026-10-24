import { defineConfig, devices } from "@playwright/test";
import { cucumberReporter, defineBddProject } from "playwright-bdd";
import path from "node:path";

const PORT = Number(process.env.PORT ?? 3000);
const baseURL = process.env.BASE_URL ?? `http://localhost:${PORT}`;
const checkpointFeature = process.env.WYATT_BDD_CHECKPOINT_FEATURE;
const appFeatures = checkpointFeature ?? "e2e/features/*.feature";
const serviceFeatures = checkpointFeature ?? "e2e/features/*/**/*.feature";
const checkpointOutputDir = process.env.WYATT_BDD_CHECKPOINT_OUTPUT;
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
    // The app project drives top-level UI features; every step must be implemented.
    {
      ...defineBddProject({
        name: "app",
        features: appFeatures,
        ...(checkpointOutputDir ? { outputDir: path.join(checkpointOutputDir, "app") } : {}),
        steps,
        ...(checkpointFeature ? { missingSteps: "fail-on-gen" as const } : {}),
      }),
      use: { ...devices["Desktop Chrome"] },
    },
    // The service project runs domain specs without a browser; unimplemented steps skip normal runs,
    // so the report doubles as a coverage view while service steps get written.
    {
      ...defineBddProject({
        name: "service",
        features: serviceFeatures,
        ...(checkpointOutputDir ? { outputDir: path.join(checkpointOutputDir, "service") } : {}),
        steps,
        missingSteps: checkpointFeature ? "fail-on-gen" : "skip-scenario",
      }),
      use: {},
    },
  ],
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: CI ? "pnpm build && pnpm start" : "pnpm dev",
        url: baseURL,
        reuseExistingServer: !CI,
        timeout: 180_000,
      },
});

