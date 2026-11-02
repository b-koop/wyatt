import "server-only";
import type { BetterAuthAdapter } from "@wyatt/auth-adapter-better-auth";
import { createBetterAuthAdapter } from "@wyatt/auth-adapter-better-auth";

let adapter: BetterAuthAdapter | undefined;

export function getAuthAdapter() {
  if (adapter) return adapter;

  const emailDelivery = emailDeliveryConfiguration();
  adapter = createBetterAuthAdapter({
    databaseUrl: requiredEnvironment("DATABASE_AUTH_URL"),
    baseURL: requiredEnvironment("BETTER_AUTH_URL"),
    organizationBaseDomain: requiredEnvironment("WYATT_ORGANIZATION_BASE_DOMAIN"),
    secret: requiredEnvironment("BETTER_AUTH_SECRET"),
    github: providerCredentials("GITHUB"),
    discord: providerCredentials("DISCORD"),
    enableDevelopmentProviders: process.env.WYATT_AUTH_DEV_PROVIDER === "true",
    ...(emailDelivery ? { emailDelivery } : {}),
  });
  return adapter;
}

export function getAuth() {
  return getAuthAdapter().auth;
}

export function getAuthProviderChoices() {
  return getAuthAdapter().providers;
}

function requiredEnvironment(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required for Wyatt authentication`);
  return value;
}

function providerCredentials(name: "GITHUB" | "DISCORD") {
  const clientId = process.env[`${name}_CLIENT_ID`];
  const clientSecret = process.env[`${name}_CLIENT_SECRET`];
  if (!clientId && !clientSecret) return undefined;
  if (!clientId || !clientSecret) throw new Error(`${name}_CLIENT_ID and ${name}_CLIENT_SECRET must be configured together`);
  return { clientId, clientSecret };
}

function emailDeliveryConfiguration() {
  const smtpUrl = process.env.WYATT_EMAIL_SMTP_URL;
  const from = process.env.WYATT_EMAIL_FROM;
  if (!smtpUrl && !from) return undefined;
  if (!smtpUrl || !from) {
    throw new Error("WYATT_EMAIL_SMTP_URL and WYATT_EMAIL_FROM must be configured together");
  }
  return { smtpUrl, from };
}
