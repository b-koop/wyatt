import { developmentOAuthToken } from "@/server/dev-oauth-provider";

export async function POST(request: Request): Promise<Response> {
  return developmentOAuthToken(request);
}
