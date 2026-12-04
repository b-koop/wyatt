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
      ...defineBddProject({
        name: "ui",
        features: appFeatures,
        ...(checkpointOutputDir ? { outputDir: path.join(checkpointOutputDir, "ui") } : {}),
        steps,
        ...(checkpointFeature ? { missingSteps: "fail-on-gen" as const } : {}),
        tags: "not @superseded and (not @auth-integration-deferred or @auth-ui-only)",
      }),
      use: { ...devices["Desktop Chrome"] },
    },
    {
      ...defineBddProject({
        name: "auth-integration",
        features: appFeatures,
        ...(checkpointOutputDir ? { outputDir: path.join(checkpointOutputDir, "auth-integration") } : {}),
        steps,
        missingSteps: "fail-on-gen",
        tags: "@auth-integration and not @superseded",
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
        steps: ["e2e/support/**/*.ts", "e2e/steps/service/**/*.ts"],
        missingSteps: checkpointFeature ? "fail-on-gen" : "skip-scenario",
        tags: "not @superseded",
      }),
      // Service fixtures share the database work queue and run their own worker.
      workers: 1,
      use: {},
    },
  ],
  webServer: serviceOnly || (process.env.BASE_URL && process.env.PLAYWRIGHT_START_WEB_SERVER !== "true")
    ? undefined
    : {
        command: CI ? "pnpm build && pnpm start" : "pnpm dev",
        url: baseURL,
        reuseExistingServer: !CI,
        timeout: 180_000,
        env: { WYATT_AUTH_E2E_MOCKS: "true" },
      },
});

