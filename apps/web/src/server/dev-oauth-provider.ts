import "server-only";
import {
  CONTRACTOR_TEST_ACCOUNT_EMAIL,
  CONTRACTOR_TEST_ACCOUNT_PERSONA_ID,
  LOCAL_DEVELOPMENT_TEST_ACCOUNT_EMAIL,
  LOCAL_DEVELOPMENT_TEST_ACCOUNT_PERSONA_ID,
  SMALL_BUSINESS_TEST_ACCOUNT_EMAIL,
  SMALL_BUSINESS_TEST_ACCOUNT_PERSONA_ID,
} from "./dev-oauth-test-account";

import { createHash, randomUUID } from "node:crypto";

interface DevelopmentClient {
  readonly providerId: "development-github" | "development-discord";
  readonly label: "GitHub" | "Discord";
  readonly clientId: string;
  readonly clientSecret: string;
  readonly emailDomain: "wyatt.test" | "discord.test";
}
type DevelopmentEmailMode = "matching" | "different" | "unverified";

interface AuthorizationCode {
  readonly client: DevelopmentClient;
  readonly personaId: string;
  readonly emailMode: DevelopmentEmailMode;
  readonly redirectURI: string;
  readonly codeChallenge: string;
  readonly codeChallengeMethod: string;
  readonly expiresAt: number;
}

interface AccessToken {
  readonly client: DevelopmentClient;
  readonly personaId: string;
  readonly emailMode: DevelopmentEmailMode;
  readonly expiresAt: number;
}

const clients: readonly DevelopmentClient[] = [
  {
    providerId: "development-github",
    label: "GitHub",
    clientId: "wyatt-dev-github",
    clientSecret: "local-only-github-secret",
    emailDomain: "wyatt.test",
  },
  {
    providerId: "development-discord",
    label: "Discord",
    clientId: "wyatt-dev-discord",
    clientSecret: "local-only-discord-secret",
    emailDomain: "discord.test",
  },
];


interface DevelopmentOAuthState {
  readonly authorizationCodes: Map<string, AuthorizationCode>;
  readonly accessTokens: Map<string, AccessToken>;
}

const runtime = globalThis as typeof globalThis & { __wyattDevelopmentOAuthState?: DevelopmentOAuthState };
const state = runtime.__wyattDevelopmentOAuthState ??= {
  authorizationCodes: new Map<string, AuthorizationCode>(),
  accessTokens: new Map<string, AccessToken>(),
};
const { authorizationCodes, accessTokens } = state;
const personaPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function developmentOAuthAuthorize(request: Request): Response {
  if (process.env.NODE_ENV === "production" || process.env.WYATT_AUTH_DEV_PROVIDER !== "true") return notFound();

  const url = new URL(request.url);
  const client = clients.find((candidate) => candidate.clientId === url.searchParams.get("client_id"));
  const redirectURI = url.searchParams.get("redirect_uri");
  const state = url.searchParams.get("state");
  const codeChallenge = url.searchParams.get("code_challenge");
  const codeChallengeMethod = url.searchParams.get("code_challenge_method");
  const personaId = readPersonaId(request.headers.get("cookie"));
  const emailMode = readDevelopmentEmailMode(request.headers.get("cookie"));
  if (
    !client ||
    !redirectURI ||
    !state ||
    !codeChallenge ||
    !codeChallengeMethod ||
    !personaId ||
    url.searchParams.get("response_type") !== "code" ||
    !isWyattCallback(redirectURI, client.providerId)
  ) return badRequest();

  const code = randomUUID();
  authorizationCodes.set(code, {
    client,
    personaId,
    emailMode,
    redirectURI,
    codeChallenge,
    codeChallengeMethod,
    expiresAt: Date.now() + 5 * 60_000,
  });

  const callback = new URL(redirectURI);
  callback.searchParams.set("code", code);
  callback.searchParams.set("state", state);
  return Response.redirect(callback, 302);
}

export async function developmentOAuthToken(request: Request): Promise<Response> {
  if (process.env.NODE_ENV === "production" || process.env.WYATT_AUTH_DEV_PROVIDER !== "true") return notFound();

  const body = new URLSearchParams(await request.text());
  const code = body.get("code");
  const redirectURI = body.get("redirect_uri");
  const verifier = body.get("code_verifier");
  const client = readClientCredentials(request.headers.get("authorization"), body);
  const authorization = code ? authorizationCodes.get(code) : undefined;
  if (
    !authorization ||
    authorization.expiresAt <= Date.now() ||
    !client ||
    authorization.client.providerId !== client.providerId ||
    authorization.redirectURI !== redirectURI ||
    !verifier ||
    !matchesChallenge(verifier, authorization.codeChallenge, authorization.codeChallengeMethod)
  ) return badRequest();

  authorizationCodes.delete(code!);
  const token = randomUUID();
  accessTokens.set(token, {
    client: authorization.client,
    personaId: authorization.personaId,
    emailMode: authorization.emailMode,
    expiresAt: Date.now() + 5 * 60_000,
  });
  return Response.json({ access_token: token, token_type: "Bearer", expires_in: 300 });
}

export function developmentOAuthUserInfo(request: Request): Response {
  if (process.env.NODE_ENV === "production" || process.env.WYATT_AUTH_DEV_PROVIDER !== "true") return notFound();

  const token = /^Bearer\s+(.+)$/i.exec(request.headers.get("authorization") ?? "")?.[1];
  const grant = token ? accessTokens.get(token) : undefined;
  if (!grant || grant.expiresAt <= Date.now()) return new Response(null, { status: 401 });

  accessTokens.delete(token!);
  const localTestAccount = grant.personaId === LOCAL_DEVELOPMENT_TEST_ACCOUNT_PERSONA_ID;
  const smallBusinessTestAccount = grant.personaId === SMALL_BUSINESS_TEST_ACCOUNT_PERSONA_ID;
  const contractorTestAccount = grant.personaId === CONTRACTOR_TEST_ACCOUNT_PERSONA_ID;
  const isLocalTestAccount = localTestAccount || smallBusinessTestAccount || contractorTestAccount;
  const matchesExistingEmail = isLocalTestAccount || grant.emailMode === "matching" || grant.client.providerId === "development-github";
  const email = localTestAccount
    ? LOCAL_DEVELOPMENT_TEST_ACCOUNT_EMAIL
    : smallBusinessTestAccount
      ? SMALL_BUSINESS_TEST_ACCOUNT_EMAIL
      : contractorTestAccount
        ? CONTRACTOR_TEST_ACCOUNT_EMAIL
    : `${matchesExistingEmail ? "existing" : "external"}-${grant.personaId}@${matchesExistingEmail ? "wyatt.test" : grant.client.emailDomain}`;
  return Response.json({
    id: `${grant.client.providerId}:${grant.personaId}`,
    email,
    name: localTestAccount ? "Local Wyatt Test Account" : smallBusinessTestAccount ? "Small Business Administrator" : contractorTestAccount ? "Contractor Test Account" : matchesExistingEmail ? "Existing Wyatt account" : "Linked provider identity",
    email_verified: grant.emailMode !== "unverified",
  });
}

function readPersonaId(cookieHeader: string | null): string | undefined {
  const value = cookieHeader?.split(";").map((cookie) => cookie.trim()).find((cookie) => cookie.startsWith("wyatt-dev-persona="))?.slice("wyatt-dev-persona=".length);
  if (!value) return undefined;
  const personaId = decodeURIComponent(value);
  return personaPattern.test(personaId) ? personaId : undefined;
}

function readDevelopmentEmailMode(cookieHeader: string | null): DevelopmentEmailMode {
  const value = cookieHeader?.split(";")
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith("wyatt-dev-email-mode="))
    ?.slice("wyatt-dev-email-mode=".length);
  if (value === "matching" || value === "unverified") return value;
  return "different";
}

function readClientCredentials(authorization: string | null, body: URLSearchParams): DevelopmentClient | undefined {
  let clientId = body.get("client_id");
  let clientSecret = body.get("client_secret");
  if (authorization?.startsWith("Basic ")) {
    const credentials = Buffer.from(authorization.slice("Basic ".length), "base64").toString("utf8");
    const separator = credentials.indexOf(":");
    if (separator < 0) return undefined;
    clientId = credentials.slice(0, separator);
    clientSecret = credentials.slice(separator + 1);
  }
  return clients.find((candidate) => candidate.clientId === clientId && candidate.clientSecret === clientSecret);
}

function matchesChallenge(verifier: string, challenge: string, method: string): boolean {
  if (method === "plain") return verifier === challenge;
  if (method !== "S256") return false;
  return createHash("sha256").update(verifier).digest("base64url") === challenge;
}

function isWyattCallback(redirectURI: string, providerId: DevelopmentClient["providerId"]): boolean {
  try {
    const callback = new URL(redirectURI);
    const baseURL = new URL(process.env.BETTER_AUTH_URL ?? "http://localhost:3000");
    return callback.origin === baseURL.origin && callback.pathname === `/api/auth/callback/${providerId}`;
  } catch {
    return false;
  }
}

function badRequest(): Response {
  return Response.json({ error: "invalid_request" }, { status: 400 });
}

function notFound(): Response {
  return Response.json({ error: "not_found" }, { status: 404 });
}
