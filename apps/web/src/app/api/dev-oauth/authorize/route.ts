import { developmentOAuthAuthorize } from "@/server/dev-oauth-provider";

export function GET(request: Request): Response {
  return developmentOAuthAuthorize(request);
}
