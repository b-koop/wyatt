import { readdir } from "node:fs/promises";
import path from "node:path";
import Link from "next/link";
import { headers } from "next/headers";
import { Suspense } from "react";
import type { OrganizationId } from "@wyatt/kernel";
import { workspaceIdFromHost } from "@wyatt/organization/contracts";
import { Button } from "@wyatt/ui";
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

  const areas = await featureAreas();
  return (
    <main className={s.main}>
      <header className={s.header}>
        <h1 className={s.title}>Wyatt</h1>
        <p className={s.lede}>{areas.length} domain areas specified. Pick one to start building.</p>
        <div className={s.actions}>
          <Button>Primary</Button>
          <Button tone="secondary">Secondary</Button>
          <Button tone="ghost">Ghost</Button>
          <Button tone="danger">Danger</Button>
        </div>
      </header>
      <ul className={s.grid}>
        {areas.map((a) => (
          <li key={a.slug} className={s.card}>
            <h2 className={s.cardTitle}>{a.name}</h2>
            <p className={s.cardMeta}>{a.personas.join(" · ")}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
const ACRONYMS = new Set(["hr", "erp"]);
const titleCase = (slug: string) =>
  slug
    .split("-")
    .map((w, i) => (ACRONYMS.has(w) ? w.toUpperCase() : w === "and" ? "&" : i === 0 ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ");

// Lists the domain areas (folders in e2e/features) so the app shell mirrors the specs.
async function featureAreas() {
  "use cache";
  const root = path.join(process.cwd(), "../../e2e", "features");
  const dirs = (await readdir(root, { withFileTypes: true })).filter((d) => d.isDirectory());
  return Promise.all(
    dirs.map(async (d) => {
      const files = await readdir(path.join(root, d.name));
      return {
        slug: d.name,
        name: titleCase(d.name),
        personas: files.filter((f) => f.endsWith(".feature")).map((f) => f.replace(".feature", "")),
      };
    }),
  ).then((a) => a.sort((x, y) => x.name.localeCompare(y.name)));
}

