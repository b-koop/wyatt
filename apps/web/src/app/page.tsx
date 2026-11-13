import Link from "next/link";
import { headers } from "next/headers";
import { Suspense } from "react";
import type { OrganizationId } from "@wyatt/kernel";
import { workspaceIdFromHost } from "@wyatt/organization/contracts";
import { createWorkspaceExecutionContext, getWorkspaceAccount } from "@/server/workspace-auth";
import { getWyatt } from "@/server/wyatt";
import * as s from "./page.css";

async function workspaceHome(organizationId: OrganizationId, requestHeaders: Headers) {
  const account = await getWorkspaceAccount(requestHeaders);
  if (!account) {
    return (
      <main className={s.main}>
        <h1>Sign in required</h1>
        <p>Sign in to access this workspace.</p>
        <Link href="/login">Sign in with GitHub or Discord</Link>
      </main>
    );
  }
  if (!account.emailVerified) {
    return (
      <main className={s.main}>
        <h1>Verify your contact email</h1>
        <p>Verify a contact email before accessing this workspace.</p>
      </main>
    );
  }

  const context = createWorkspaceExecutionContext(organizationId, account.principal);
  const wyatt = getWyatt();
  const workspace = await wyatt.modules.organization.getWorkspace(context, {});
  if (!workspace.ok || !workspace.value.isInitialAdministrator) {
    return (
      <main className={s.main}>
        <h1>Workspace access unavailable</h1>
        <p role="alert">Wyatt could not verify access to this workspace. Sign in with an authorized account to continue.</p>
        <Link href="/login">Return to sign in</Link>
      </main>
    );
  }

  return (
    <main className={s.main}>
      <header className={s.header}>
        <h1 className={s.title}>{workspace.value.name}</h1>
        <p className={s.lede}>{workspace.value.primaryOperatingJurisdiction}</p>
      </header>
      <p>Workspace: {workspace.value.name}</p>
      <p>You are the initial administrator.</p>
    </main>
  );
}

function requiredEnvironment(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required for workspace host resolution`);
  return value;
}

export default function Home() {
  return (
    <Suspense fallback={<main className={s.main} aria-busy="true">Loading Wyatt…</main>}>
      <HomeContent />
    </Suspense>
  );
}

async function HomeContent() {
  const requestHeaders = await headers();
  const organizationId = workspaceIdFromHost(
    requestHeaders.get("host") ?? "",
    requiredEnvironment("WYATT_ORGANIZATION_BASE_DOMAIN"),
  );
  if (organizationId) return workspaceHome(organizationId, requestHeaders);

  return (
    <main className={s.main}>
      <header className={s.header}>
        <h1 className={s.title}>Dashboard</h1>
        <p className={s.lede}>Welcome to Wyatt. Choose where you want to go next.</p>
      </header>
      <nav aria-label="Dashboard entry points">
        <ul className={s.grid}>
          <li className={s.card}>
            <h2 className={s.cardTitle}>Sign in</h2>
            <p className={s.cardMeta}>Continue to your Wyatt account.</p>
            <Link href="/login">Sign in</Link>
          </li>
          <li className={s.card}>
            <h2 className={s.cardTitle}>Tracking</h2>
            <p className={s.cardMeta}>Browse the product areas and theme preview.</p>
            <Link href="/tracking">Tracking</Link>
          </li>
        </ul>
      </nav>
    </main>
  );
}

