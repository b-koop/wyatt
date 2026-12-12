import { defineConfig, devices } from "@playwright/test";
import { cucumberReporter, defineBddProject } from "playwright-bdd";
import path from "node:path";

const PORT = Number(process.env.PORT ?? 3100);
const baseURL = process.env.BASE_URL ?? `http://localhost:${PORT}`;
const checkpointFeature = process.env.WYATT_BDD_CHECKPOINT_FEATURE;
const checkpointProject = process.env.WYATT_BDD_CHECKPOINT_PROJECT;
const appFeatures = checkpointFeature ?? "e2e/features/*.feature";
const authFeatures = checkpointFeature ?? [appFeatures, "e2e/features/dashboards/*.feature"];
const serviceFeatures = checkpointFeature ?? "e2e/features/*/**/*.feature";
const checkpointFeaturesFor = (project: string, normalFeatures: string | string[]) =>
  checkpointFeature && checkpointProject ? (checkpointProject === project ? checkpointFeature : []) : normalFeatures;
const checkpointOutputDir = process.env.WYATT_BDD_CHECKPOINT_OUTPUT;
const CI = !!process.env.CI;
const artifactOutputDir = process.env.WYATT_PLAYWRIGHT_OUTPUT_DIR;

// UI features use browser steps; domain scenarios are in-process service specs.
const steps = ["e2e/support/**/*.ts", "e2e/steps/ui/**/*.ts"];

const requestedProjects = process.argv.flatMap((argument, index) => {
  if (argument.startsWith("--project=")) return [argument.slice("--project=".length)];
  return argument === "--project" ? [process.argv[index + 1]] : [];
});
const unified = process.env.WYATT_UNIFIED_E2E === "true";
const authURL = process.env.WYATT_E2E_AUTH_URL;
const localAuthDomain = unified && !!authURL && new URL(authURL).hostname === "auth.localtest.me";
const needsAuthServer = unified && !!authURL && process.env.WYATT_E2E_START_AUTH_SERVER !== "false"
  && (requestedProjects.length === 0 || requestedProjects.includes("auth-integration"));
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
    trace: CI || unified ? "retain-on-failure" : "on-first-retry",
    video: CI || unified ? "on" : "off",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      ...defineBddProject({
        name: "ui",
        features: checkpointFeaturesFor("ui", appFeatures),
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
        features: checkpointFeaturesFor("auth-integration", authFeatures),
        ...(checkpointOutputDir ? { outputDir: path.join(checkpointOutputDir, "auth-integration") } : {}),
        steps,
        missingSteps: "fail-on-gen",
        tags: "@auth-integration and not @superseded",
      }),
      use: {
        ...devices["Desktop Chrome"],
        ...(unified && authURL ? { baseURL: authURL } : {}),
        ...(localAuthDomain ? {
          launchOptions: { args: [
            "--no-proxy-server",
            "--host-resolver-rules=MAP *.localtest.me 127.0.0.1, MAP localtest.me 127.0.0.1",
          ] },
        } : {}),
      },
    },
    // Service scenarios run without a browser. Defined placeholders fail and drafts with missing definitions skip.
    {
      ...defineBddProject({
        name: "service",
        features: checkpointFeaturesFor("service", serviceFeatures),
        ...(checkpointOutputDir ? { outputDir: path.join(checkpointOutputDir, "service") } : {}),
        steps: ["e2e/support/**/*.ts", "e2e/steps/service/**/*.ts"],
        missingSteps: checkpointFeature ? "fail-on-gen" : "skip-scenario",
        tags: "not @superseded and not @auth-integration",
      }),
      // Service fixtures share the database work queue and run their own worker.
      workers: 1,
      use: {},
    },
  ],
  webServer: [
    ...(needsUiServer && (!process.env.BASE_URL || process.env.PLAYWRIGHT_START_WEB_SERVER === "true") ? [{
      command: "pnpm --filter @wyatt/web dev --hostname 127.0.0.1",
      url: new URL("/login", baseURL).toString(),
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
    }] : []),
    ...(needsAuthServer && authURL ? [{
      command: "pnpm --filter @wyatt/web dev --hostname 127.0.0.1",
      url: `http://127.0.0.1:${new URL(authURL).port}`,
      reuseExistingServer: false,
      timeout: 180_000,
      env: {
        PORT: new URL(authURL).port,
        WYATT_NEXT_DIST_DIR: ".next-auth-integration-bdd",
        WYATT_E2E_TEST_ACCOUNTS: "true",
        WYATT_AUTH_E2E_MOCKS: "false",
      },
    }] : []),
  ],
});
