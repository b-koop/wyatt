import { cookies } from 'next/headers';
import { getWorkspaceAccount } from '@/server/workspace-auth';
import { workspaceIdFromHost } from '@wyatt/organization/contracts';
import {
  CONTRACTOR_INVITATION_COOKIE,
  createAuthenticationRouteURL,
  createWorkspaceRouteURL,
} from '@/server/workspace-auth';

export async function GET(request: Request): Promise<Response> {
  const requestURL = new URL(request.url);
  const cookieStore = await cookies();
  cookieStore.delete(CONTRACTOR_INVITATION_COOKIE);
  const baseDomain = process.env.WYATT_ORGANIZATION_BASE_DOMAIN;
  const organizationId = baseDomain
    ? workspaceIdFromHost(request.headers.get('host') ?? '', baseDomain)
    : undefined;
  const tokens = requestURL.searchParams.getAll('invitation');
  if (!baseDomain || !organizationId || tokens.length !== 1 || !/^[A-Za-z0-9_-]{43}$/.test(tokens[0] ?? '')) {
    const destination = organizationId && baseDomain
      ? createWorkspaceRouteURL(organizationId, baseDomain, '/login')
      : createAuthenticationRouteURL('/login');
    destination.searchParams.set('error', 'invitation-invalid');
    return Response.redirect(destination, 303);
  }

  cookieStore.set(CONTRACTOR_INVITATION_COOKIE, tokens[0]!, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' || requestURL.protocol === 'https:',
    path: '/',
  });
  const account = await getWorkspaceAccount(request.headers);
  return Response.redirect(
    createWorkspaceRouteURL(organizationId, baseDomain, account ? '/api/contractor-invitation/redeem' : '/login'),
    303,
  );
}
