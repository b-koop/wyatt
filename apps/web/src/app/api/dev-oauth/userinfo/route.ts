import { developmentOAuthUserInfo } from "@/server/dev-oauth-provider";

export function GET(request: Request): Response {
  return developmentOAuthUserInfo(request);
}
