import {
  CONTRACTOR_TEST_ACCOUNT_PERSONA_ID,
  LOCAL_DEVELOPMENT_TEST_ACCOUNT_PERSONA_ID,
  SMALL_BUSINESS_TEST_ACCOUNT_PERSONA_ID,
} from "@/server/dev-oauth-test-account";

export async function POST(request: Request): Promise<Response> {
  const origin = request.headers.get("origin");
  const configuredOrigin = process.env.BETTER_AUTH_URL
    ? new URL(process.env.BETTER_AUTH_URL).origin
    : undefined;
  if (
    process.env.NODE_ENV === "production" ||
    process.env.WYATT_AUTH_DEV_PROVIDER !== "true" ||
    !origin ||
    origin !== configuredOrigin
  ) {
    return new Response(null, { status: 404 });
  }

  let account: string | undefined;
  try {
    account = (await request.json() as { account?: string }).account;
  } catch {
    // An empty body selects the original generic local test account.
  }
  const personaId = account === "contractor"
    ? CONTRACTOR_TEST_ACCOUNT_PERSONA_ID
    : account === "small-business-admin"
      ? SMALL_BUSINESS_TEST_ACCOUNT_PERSONA_ID
    : account === undefined || account === "local"
      ? LOCAL_DEVELOPMENT_TEST_ACCOUNT_PERSONA_ID
      : undefined;
  if (!personaId) return new Response(null, { status: 400 });

  const secure = new URL(origin).protocol === "https:" ? "; Secure" : "";

  const cookieAttributes = `Path=/; HttpOnly; SameSite=Lax; Max-Age=300${secure}`;
  const headers = new Headers({ "cache-control": "no-store" });
  headers.append("set-cookie", `wyatt-dev-persona=${personaId}; ${cookieAttributes}`);
  headers.append("set-cookie", `wyatt-dev-email-mode=matching; ${cookieAttributes}`);
  return new Response(null, { status: 204, headers });
}
