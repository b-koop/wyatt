import { getAuthAdapter } from "@/server/auth";

export async function DELETE(request: Request): Promise<Response> {
  if (process.env.NODE_ENV === "production" || process.env.WYATT_AUTH_DEV_PROVIDER !== "true") {
    return new Response(null, { status: 404 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "invalid_request" }, { status: 400 });
  }
  if (!payload || typeof payload !== "object" || !("personaId" in payload) || typeof payload.personaId !== "string") {
    return Response.json({ error: "invalid_request" }, { status: 400 });
  }

  try {
    await getAuthAdapter().removeDevelopmentPersona(payload.personaId);
    return new Response(null, { status: 204 });
  } catch (error) {
    if (error instanceof TypeError) return Response.json({ error: "invalid_request" }, { status: 400 });
    throw error;
  }
}
