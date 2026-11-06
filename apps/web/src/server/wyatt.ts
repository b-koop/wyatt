import "server-only";
import { createDatabase } from "@wyatt/db";
import { createWyattApplication, type WyattApplication } from "@wyatt/service";

let application: WyattApplication | undefined;

export function getWyatt(): WyattApplication {
  if (application) return application;
  const databaseUrl = requiredEnvironment("DATABASE_APP_URL");
  const organizationBaseDomain = requiredEnvironment("WYATT_ORGANIZATION_BASE_DOMAIN");
  application = createWyattApplication({
    database: createDatabase(databaseUrl),
    organizationBaseDomain,
  });
  return application;
}

function requiredEnvironment(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required for Wyatt organization access`);
  return value;
}
