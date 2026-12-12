import Link from 'next/link';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { workspaceIdFromHost } from '@wyatt/organization/contracts';
import { createWorkspaceExecutionContext, getWorkspaceAccount } from '@/server/workspace-auth';
import { getWyatt } from '@/server/wyatt';
import { ContractorAccessPending } from './contractor-access-pending';

export default function ContractorOnboardingPage() {
  return (
    <Suspense fallback={<main aria-busy="true"><h1>Loading contractor onboarding…</h1></main>}>
      <ContractorOnboardingContent />
    </Suspense>
  );
}

async function ContractorOnboardingContent() {
  const requestHeaders = await headers();
  const baseDomain = process.env.WYATT_ORGANIZATION_BASE_DOMAIN;
  if (!baseDomain) throw new Error('WYATT_ORGANIZATION_BASE_DOMAIN is required for workspace host resolution');
  const organizationId = workspaceIdFromHost(requestHeaders.get('host') ?? '', baseDomain);
  if (!organizationId) notFound();

  const account = await getWorkspaceAccount(requestHeaders);
  if (!account) {
    return (
      <main>
        <h1>Sign in required</h1>
        <p>Sign in with the account that received the contractor invitation.</p>
        <Link href="/login">Sign in</Link>
      </main>
    );
  }
  if (!account.emailVerified) {
    return (
      <main>
        <h1>Verify your contact email</h1>
        <p>Verify your contact email before entering contractor onboarding.</p>
      </main>
    );
  }

  const context = createWorkspaceExecutionContext(organizationId, account.principal);
  const membership = await getWyatt().modules.access.getContractorMembership(context, {});
  if (!membership.ok) {
    if (membership.error.code === 'not_found') {
      return (
        <main>
          <h1>Contractor access is being prepared</h1>
          <ContractorAccessPending />
        </main>
      );
    }
    return (
      <main>
        <h1>Contractor access unavailable</h1>
        <p role="alert">Wyatt could not verify access to contractor onboarding.</p>
        <Link href="/login">Return to sign in</Link>
      </main>
    );
  }

  return (
    <main>
      <h1>Contractor onboarding</h1>
      <p>You have been invited to begin contractor onboarding.</p>
      <Link href="/dashboard">Open my dashboard</Link>
    </main>
  );
}
