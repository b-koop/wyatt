import { createCandidateOfferContext, createCandidateOfferRouteURL } from "@/server/candidate-offer";
import { getWyatt } from "@/server/wyatt";

export async function POST(request: Request): Promise<Response> {
  const baseDomain = process.env.WYATT_ORGANIZATION_BASE_DOMAIN;
  const context = createCandidateOfferContext(request.headers.get("host") ?? "");
  if (!baseDomain || !context) return new Response("Offer link unavailable", { status: 404 });

  const form = await request.formData();
  const offerId = textField(form, "offerId");
  const token = textField(form, "token");
  const response = textField(form, "response");
  if (!offerId || !token || !isOfferResponse(response)) {
    return Response.redirect(createCandidateOfferRouteURL(context.organizationId, baseDomain, "/candidate-offer/unavailable", request.url), 303);
  }

  const result = await getWyatt().modules.recruiting.respondToOffer(context, {
    offerId,
    token,
    response,
  });
  const path = result.ok ? "/candidate-offer/responded" : "/candidate-offer/unavailable";
  return Response.redirect(createCandidateOfferRouteURL(context.organizationId, baseDomain, path, request.url), 303);
}

function textField(form: FormData, name: string): string | undefined {
  const value = form.get(name);
  return typeof value === "string" ? value : undefined;
}

function isOfferResponse(value: string | undefined): value is "accepted" | "declined" | "requests_changes" {
  return value === "accepted" || value === "declined" || value === "requests_changes";
}
