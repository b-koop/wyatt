import type { SocialProviderChoice } from "@wyatt/auth";
export type { SocialProviderChoice } from "@wyatt/auth";
import type { Auth, BetterAuthOptions } from "better-auth";
import { betterAuth } from "better-auth";
import { genericOAuth } from "better-auth/plugins";
import nodemailer from "nodemailer";
import { Pool } from "pg";

export interface SocialProviderCredential {
  readonly clientId: string;
  readonly clientSecret: string;
}

export interface BetterAuthAdapterOptions {
  readonly databaseUrl: string;
  readonly baseURL: string;
  readonly organizationBaseDomain: string;
  readonly secret: string;
  readonly emailDelivery?: {
    readonly smtpUrl: string;
    readonly from: string;
  };
  readonly github?: SocialProviderCredential;
  readonly discord?: SocialProviderCredential;
  readonly enableDevelopmentProviders?: boolean;
}

export interface BetterAuthAdapter {
  readonly auth: Auth;
  readonly providers: readonly SocialProviderChoice[];
  close(): Promise<void>;
  removeDevelopmentPersona(personaId: string): Promise<void>;
}

function organizationAuthConfiguration(baseURL: string, configuredBaseDomain: string) {
  const domain = configuredBaseDomain.trim().toLowerCase().replace(/\.$/, '');
  if (!domain || domain.startsWith('.') || /[/:?#\s]/.test(domain) || new URL(`https://${domain}`).hostname !== domain) {
    throw new TypeError('WYATT_ORGANIZATION_BASE_DOMAIN must be a hostname without scheme, port, or path');
  }

  const base = new URL(baseURL);
  if (base.hostname !== domain && !base.hostname.endsWith(`.${domain}`)) {
    throw new TypeError('BETTER_AUTH_URL must use WYATT_ORGANIZATION_BASE_DOMAIN or one of its subdomains');
  }
  const originForHost = (host: string) => `${base.protocol}//${host}${base.port ? `:${base.port}` : ''}`;
  return {
    domain: `.${domain}`,
    trustedOrigins: [...new Set([base.origin, originForHost(domain), originForHost(`*.${domain}`)])],
  };
}


export function createBetterAuthAdapter(options: BetterAuthAdapterOptions): BetterAuthAdapter {
  if (!options.databaseUrl) throw new Error("DATABASE_AUTH_URL is required for Better Auth persistence");
  if (!options.baseURL) throw new Error("BETTER_AUTH_URL is required for Better Auth");
  if (!options.secret) throw new Error("BETTER_AUTH_SECRET is required for Better Auth");
  if (process.env.NODE_ENV === "production" && options.enableDevelopmentProviders) {
    throw new Error("Development OAuth providers cannot be enabled in production");
  }
  const emailTransport = options.emailDelivery ? createEmailTransport(options.emailDelivery) : undefined;
  const organizationAuth = organizationAuthConfiguration(options.baseURL, options.organizationBaseDomain);

  const pool = new Pool({
    connectionString: options.databaseUrl,
    options: "-c search_path=auth",
  });

  const developmentProviders = options.enableDevelopmentProviders
    ? genericOAuth({
        config: [
          developmentProvider(options.baseURL, "github"),
          developmentProvider(options.baseURL, "discord"),
        ],
      })
    : undefined;

  const socialProviders = {
    ...(options.github ? { github: options.github } : {}),
    ...(options.discord ? { discord: options.discord } : {}),
  };

  const authOptions: BetterAuthOptions = {
    logger: {
      disabled: process.env.NODE_ENV !== "production" && process.env.WYATT_AUTH_E2E_MOCKS === "true",
    },
    appName: "Wyatt",
    baseURL: options.baseURL,
    trustedOrigins: organizationAuth.trustedOrigins,
    advanced: {
      crossSubDomainCookies: {
        enabled: true,
        domain: organizationAuth.domain,
      },
    },
    secret: options.secret,
    user: {
      changeEmail: {
        enabled: true,
        updateEmailWithoutVerification: false,
      },
    },
    emailVerification: {
      sendVerificationEmail: async ({ user, url }) => {
        if (!emailTransport || !options.emailDelivery) {
          throw new Error("WYATT_EMAIL_SMTP_URL and WYATT_EMAIL_FROM are required to send contact-email verification");
        }
        await emailTransport.sendMail({
          from: options.emailDelivery.from,
          to: user.email,
          subject: "Verify your Wyatt contact email",
          text: `Verify your contact email for Wyatt by opening this link:\n\n${url}\n\nIf you did not request this email, you can ignore it.`,
        });
      },
    },
    database: pool,
    account: {
      accountLinking: {
        enabled: true,
        allowDifferentEmails: true,
        disableImplicitLinking: false,
        updateUserInfoOnLink: false,
      },
    },
    socialProviders,
    plugins: developmentProviders ? [developmentProviders] : [],
  };
  const auth = betterAuth(authOptions);

  const providers: readonly SocialProviderChoice[] = options.enableDevelopmentProviders
    ? [
        { providerId: "development-github", name: "GitHub" },
        { providerId: "development-discord", name: "Discord" },
      ]
    : [
        ...(options.github ? [{ providerId: "github" as const, name: "GitHub" as const }] : []),
        ...(options.discord ? [{ providerId: "discord" as const, name: "Discord" as const }] : []),
      ];

  return {
    auth,
    providers,
    async close() {
      emailTransport?.close();
      await pool.end();
    },
    async removeDevelopmentPersona(personaId: string) {
      if (process.env.NODE_ENV === "production" || !options.enableDevelopmentProviders) {
        throw new Error("Development personas are unavailable outside development and test");
      }
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(personaId)) {
        throw new TypeError("Development persona ID must be a UUID");
      }
      await pool.query(
        `DELETE FROM auth."user" AS u
         USING auth.account AS a
         WHERE a."userId" = u.id AND a."accountId" = ANY($1::text[])`,
        [[`development-github:${personaId}`, `development-discord:${personaId}`]],
      );
    },
  };
}
function createEmailTransport(configuration: NonNullable<BetterAuthAdapterOptions["emailDelivery"]>) {
  const smtpURL = new URL(configuration.smtpUrl);
  if (smtpURL.protocol !== "smtp:" && smtpURL.protocol !== "smtps:") {
    throw new TypeError("WYATT_EMAIL_SMTP_URL must use smtp:// or smtps://");
  }
  if (!configuration.from.trim()) throw new TypeError("WYATT_EMAIL_FROM must not be empty");
  return nodemailer.createTransport(configuration.smtpUrl);
}

function developmentProvider(baseURL: string, provider: "github" | "discord") {
  const providerId = `development-${provider}`;
  const userInfoURL = new URL("/api/dev-oauth/userinfo", baseURL).toString();
  return {
    providerId,
    clientId: `wyatt-dev-${provider}`,
    clientSecret: `local-only-${provider}-secret`,
    authorizationUrl: new URL("/api/dev-oauth/authorize", baseURL).toString(),
    tokenUrl: new URL("/api/dev-oauth/token", baseURL).toString(),
    scopes: ["email", "profile"],
    getUserInfo: async (tokens: { accessToken?: string }) => {
      if (!tokens.accessToken) return null;
      const response = await fetch(userInfoURL, {
        headers: { authorization: `Bearer ${tokens.accessToken}` },
        cache: "no-store",
      });
      if (!response.ok) return null;
      const profile = await response.json() as {
        id: string;
        email: string;
        name: string;
        email_verified: boolean;
      };
      return {
        id: profile.id,
        email: profile.email,
        name: profile.name,
        emailVerified: profile.email_verified,
      };
    },
  };
}
