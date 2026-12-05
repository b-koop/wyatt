import { defineConfig, devices } from "@playwright/test";
import { cucumberReporter, defineBddProject } from "playwright-bdd";
import path from "node:path";

const PORT = Number(process.env.PORT ?? 3100);
const baseURL = process.env.BASE_URL ?? `http://localhost:${PORT}`;
const checkpointFeature = process.env.WYATT_BDD_CHECKPOINT_FEATURE;
const appFeatures = checkpointFeature ?? "e2e/features/*.feature";
const serviceFeatures = checkpointFeature ?? "e2e/features/*/**/*.feature";
const checkpointOutputDir = process.env.WYATT_BDD_CHECKPOINT_OUTPUT;
const CI = !!process.env.CI;
const artifactOutputDir = process.env.WYATT_PLAYWRIGHT_OUTPUT_DIR;

// UI features use browser steps; domain scenarios are in-process service specs.
const steps = ["e2e/support/**/*.ts", "e2e/steps/ui/**/*.ts"];

const requestedProjects = process.argv.flatMap((argument, index) => {
  if (argument.startsWith("--project=")) return [argument.slice("--project=".length)];
  return argument === "--project" ? [process.argv[index + 1]] : [];
});
const needsUiServer = requestedProjects.length === 0 || requestedProjects.includes("ui");

export default defineConfig({
  fullyParallel: true,
  forbidOnly: true,
  retries: CI ? 2 : 0,
  workers: CI ? 2 : undefined,
  ...(artifactOutputDir && { outputDir: artifactOutputDir }),
  reporter: [
    ["list"],
    ["html", { open: "never" }],
    cucumberReporter("html", { outputFile: "cucumber-report/index.html" }),
  ],
  use: {
    baseURL,
    trace: CI ? "retain-on-failure" : "on-first-retry",
    video: CI ? "on" : "off",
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
  webServer: !needsUiServer || (process.env.BASE_URL && process.env.PLAYWRIGHT_START_WEB_SERVER !== "true")
    ? undefined
    : {
        command: "pnpm --filter @wyatt/web dev --hostname 127.0.0.1",
        url: baseURL,
        reuseExistingServer: false,
        timeout: 180_000,
        env: {
          PORT: String(PORT),
          WYATT_NEXT_DIST_DIR: ".next-auth-test",
          WYATT_E2E_TEST_ACCOUNTS: "true",
          WYATT_AUTH_E2E_MOCKS: "true",
          WYATT_AUTH_DEV_PROVIDER: "true",
          WYATT_ORGANIZATION_BASE_DOMAIN: "test.localhost",
          BETTER_AUTH_URL: `http://auth.test.localhost:${PORT}`,
          BETTER_AUTH_SECRET: "wyatt-ui-test-only-unused-auth-secret",
          DATABASE_AUTH_URL: "postgres://unused:unused@127.0.0.1:1/unused",
        },
      },
});
