import { LOCAL_DEVELOPMENT_TEST_ACCOUNT_PERSONA_ID } from "@/server/dev-oauth-test-account";

export function POST(request: Request): Response {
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

  const secure = new URL(origin).protocol === "https:" ? "; Secure" : "";

  const cookieAttributes = `Path=/; HttpOnly; SameSite=Lax; Max-Age=300${secure}`;
  const headers = new Headers({ "cache-control": "no-store" });
  headers.append("set-cookie", `wyatt-dev-persona=${LOCAL_DEVELOPMENT_TEST_ACCOUNT_PERSONA_ID}; ${cookieAttributes}`);
  headers.append("set-cookie", `wyatt-dev-email-mode=matching; ${cookieAttributes}`);
  return new Response(null, { status: 204, headers });
}
