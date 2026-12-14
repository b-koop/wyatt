import Link from "next/link";
import { headers } from "next/headers";
import { Suspense } from "react";
import type { OrganizationId } from "@wyatt/kernel";
import { workspaceIdFromHost } from "@wyatt/organization/contracts";
import { createWorkspaceExecutionContext, getWorkspaceAccount } from "@/server/workspace-auth";
import { getWyatt } from "@/server/wyatt";
import * as s from "./page.css";
import { WorkspaceNavigation } from "./workspace-frame";
import * as frameStyles from "./workspace-frame.css";
import * as homeStyles from "./public-home.css";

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
    <div className={frameStyles.shell}>
      <WorkspaceNavigation navigationLabel="Workspace navigation" navigation={
        <>
          <a className={frameStyles.navLink} href="#workspace-overview">Overview</a>
          <a className={frameStyles.navLink} href="#workspace-access">Access</a>
        </>
      } />
      <main className={homeStyles.main}>
        <header className={s.workspaceHeader} id="workspace-overview" tabIndex={-1}>
          <h1 className={s.workspaceTitle}>{workspace.value.name}</h1>
          <p className={s.lede}>Workspace: {workspace.value.name}</p>
        </header>
        <div className={s.workspaceDetails}>
          <section className={s.workspaceCard} aria-labelledby="workspace-jurisdiction">
            <h2 className={s.cardTitle} id="workspace-jurisdiction">Primary operating jurisdiction</h2>
            <p className={s.cardMeta}>{workspace.value.primaryOperatingJurisdiction}</p>
          </section>
          <section className={s.workspaceCard} id="workspace-access" tabIndex={-1} aria-labelledby="workspace-access-title">
            <h2 className={s.cardTitle} id="workspace-access-title">Workspace access</h2>
            <p className={s.cardMeta}>You are the initial administrator.</p>
            <div className={s.actions}>
              <Link className={s.publicHomeLink} href="/dashboard">Open dashboard</Link>
              <Link className={s.publicHomeLink} href="/settings/workspace-roles">Manage workspace roles</Link>
            </div>
          </section>
        </div>
      </main>
    </div>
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

function PublicHome() {
  return (
    <div className={frameStyles.shell}>
      <WorkspaceNavigation navigation={
        <>
          <Link className={frameStyles.navLink} href="#customization">Customization</Link>
          <Link className={`${frameStyles.navLink} ${frameStyles.navSignIn}`} href="/login">Sign in</Link>
        </>
      } />
      <main className={homeStyles.main}>
        <section className={homeStyles.hero} aria-labelledby="home-title">
          <div className={homeStyles.heroArtwork} aria-hidden="true" />
          <div className={homeStyles.heroContent}>
            <h1 className={homeStyles.title} id="home-title">
              A clearer home for <span className={homeStyles.titleAccent}>people operations.</span>
            </h1>
            <p className={homeStyles.lede}>
              Teams manage people and business operations in an adaptable workspace, tailored to how their organization works.
            </p>
            <div className={homeStyles.actions}>
              <Link className={homeStyles.primaryAction} href="/login?next=%2Fonboarding%2Forganization">
                Create a workspace
              </Link>
              <Link className={homeStyles.secondaryAction} href="/demo">Try the demo</Link>
              <Link className={homeStyles.secondaryAction} href="/login">Sign in</Link>
            </div>
            <p className={homeStyles.actionNote}>Sign in to create a workspace.</p>
          </div>
        </section>

        <section className={homeStyles.areas} id="product-areas" aria-labelledby="areas-title">
          <h2 className={homeStyles.sectionTitle} id="areas-title">Run your organization, together.</h2>
          <ul className={homeStyles.areaGrid}>
            <li className={homeStyles.areaCard}>
              <svg className={homeStyles.areaIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="9" cy="8" r="3.25" />
                <path d="M3 20v-1.5a6 6 0 0 1 12 0V20M16 5.2a3.3 3.3 0 0 1 0 6.4M18 14a4.5 4.5 0 0 1 3 4.25V20" />
              </svg>
              <h3 className={homeStyles.areaTitle}>People</h3>
              <p className={homeStyles.areaDescription}>Keep your people information organized and accessible.</p>
            </li>
            <li className={homeStyles.areaCard}>
              <svg className={homeStyles.areaIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="7" width="18" height="14" rx="2" />
                <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2" />
              </svg>
              <h3 className={homeStyles.areaTitle}>Work</h3>
              <p className={homeStyles.areaDescription}>Coordinate teams, time, and everyday work across your organization.</p>
            </li>
            <li className={homeStyles.areaCard}>
              <svg className={homeStyles.areaIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m12 3 9 5-9 5-9-5 9-5Z" />
                <path d="m3 12 9 5 9-5M3 16l9 5 9-5" />
              </svg>
              <h3 className={homeStyles.areaTitle}>Operations</h3>
              <p className={homeStyles.areaDescription}>Bring core business operations together in one workspace.</p>
            </li>
          </ul>
          <div className={homeStyles.customization} id="customization">
            <p className={homeStyles.customizationText}>Each workspace can reflect its organization with its own brand and terminology.</p>
            <Link className={homeStyles.customizationLink} href="/products">Explore product areas</Link>
          </div>
        </section>
      </main>
    </div>
  );
}

async function HomeContent() {
  const requestHeaders = await headers();
  const organizationId = workspaceIdFromHost(
    requestHeaders.get("host") ?? "",
    requiredEnvironment("WYATT_ORGANIZATION_BASE_DOMAIN"),
  );
  if (organizationId) return workspaceHome(organizationId, requestHeaders);

  return <PublicHome />;
}

