import { cookies } from 'next/headers';
import type { OrganizationId } from '@wyatt/kernel';
import { workspaceIdFromHost } from '@wyatt/organization/contracts';
import {
  createAuthenticationRouteURL,
  createWorkspaceExecutionContext,
  createWorkspaceRouteURL,
  CONTRACTOR_INVITATION_COOKIE,
  getWorkspaceAccount,
} from '@/server/workspace-auth';
import { getWyatt } from '@/server/wyatt';

export async function GET(request: Request): Promise<Response> {
  const baseDomain = process.env.WYATT_ORGANIZATION_BASE_DOMAIN;
  const organizationId = baseDomain
    ? workspaceIdFromHost(request.headers.get('host') ?? '', baseDomain)
    : undefined;
  if (!baseDomain || !organizationId) return redirectToAuthenticationLogin('invitation-invalid');

  const account = await getWorkspaceAccount(request.headers);
  if (!account) return Response.redirect(createWorkspaceRouteURL(organizationId, baseDomain, '/login'), 303);
  if (!account.emailVerified || !account.principal.verifiedContactEmail) {
    return redirectToWorkspaceLogin(organizationId, baseDomain, 'invitation-contact-email-required');
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(CONTRACTOR_INVITATION_COOKIE)?.value;
  if (!token) return redirectToWorkspaceLogin(organizationId, baseDomain, 'invitation-invalid');

  const context = createWorkspaceExecutionContext(organizationId, account.principal);
  const result = await getWyatt().modules.onboarding.redeemContractorInvitation(context, { token });
  if (!result.ok) {
    const error = result.error.code === 'forbidden' ? 'invitation-email-mismatch' : 'invitation-invalid';
    if (error !== 'invitation-email-mismatch') cookieStore.delete(CONTRACTOR_INVITATION_COOKIE);
    return redirectToWorkspaceLogin(organizationId, baseDomain, error);
  }
  cookieStore.delete(CONTRACTOR_INVITATION_COOKIE);
  return Response.redirect(createWorkspaceRouteURL(organizationId, baseDomain, '/onboarding/contractor'), 303);
}

function redirectToAuthenticationLogin(error: string): Response {
  const destination = createAuthenticationRouteURL('/login');
  destination.searchParams.set('error', error);
  return Response.redirect(destination, 303);
}

function redirectToWorkspaceLogin(
  organizationId: OrganizationId,
  baseDomain: string,
  error: string,
): Response {
  const destination = createWorkspaceRouteURL(organizationId, baseDomain, '/login');
  destination.searchParams.set('error', error);
  return Response.redirect(destination, 303);
}
