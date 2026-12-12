import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { workspaceIdFromHost } from "@wyatt/organization/contracts";
import { Suspense } from "react";
import { getTestAccount, testSignInEnabled } from "@/server/test-accounts";
import { signOutOfTestAccount } from "../login/test-account-actions";
import * as styles from "../page.css";
import { WorkspaceNavigation } from "../workspace-frame";
import * as frame from "../workspace-frame.css";
import * as dashboard from "./dashboard.css";
import { dashboardSamples } from "./sample-dashboard";
import { LiveDashboard } from "./live-dashboard";

export default function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  return (
    <Suspense fallback={<main className={styles.main} aria-busy="true">Loading Wyatt…</main>}>
      <DashboardContent searchParams={searchParams} />
    </Suspense>
  );
}

async function DashboardContent({ searchParams }: Pick<PageProps<"/dashboard">, "searchParams">) {
  const requestHeaders = await headers();
  const host = requestHeaders.get("host");
  if (testSignInEnabled(host)) return <TestDashboard host={host} />;

  const baseDomain = process.env.WYATT_ORGANIZATION_BASE_DOMAIN;
  if (!baseDomain) notFound();
  const organizationId = workspaceIdFromHost(host ?? "", baseDomain);
  if (!organizationId) notFound();

  const { evidence, equipment, timeAway, documentReview } = await searchParams;
  return <LiveDashboard
    organizationId={organizationId}
    requestHeaders={requestHeaders}
    evidenceRequestId={typeof evidence === "string" ? evidence : undefined}
    equipmentRequestId={typeof equipment === "string" ? equipment : undefined}
    timeAwayRequestId={typeof timeAway === "string" ? timeAway : undefined}
    documentReviewId={typeof documentReview === "string" ? documentReview : undefined}
  />;
}

async function TestDashboard({ host }: { host: string | null }) {
  const account = await getTestAccount(host);
  if (!account) {
    return (
      <main className={styles.main}>
        <h1>Sign in required</h1>
        <Link href="/login">Choose a test account</Link>
      </main>
    );
  }

  const sample = dashboardSamples[account.id];

  return (
    <div className={frame.shell}>
      <WorkspaceNavigation
        navigationLabel="Dashboard navigation"
        navigation={
          <>
            <a className={frame.navLink} href="#dashboard-overview">Overview</a>
            <a className={frame.navLink} href="#sample-work">Sample work</a>
          </>
        }
      />
      <main className={dashboard.main} id="dashboard-overview">
        <section className={dashboard.masthead} aria-label="Test session">
          <div>
            <h1 className={styles.title}>Wyatt</h1>
            <p className={styles.cardMeta}>Signed in as {account.email}</p>
            <p className={styles.cardMeta}>Role: {account.role}</p>
          </div>
          <form action={signOutOfTestAccount}>
            <button className={dashboard.signOut} type="submit">Sign out</button>
          </form>
        </section>

        <section className={styles.header} aria-labelledby="sample-dashboard-title">
          <div>
            <span className={dashboard.status}>Sample data</span>
            <h2 id="sample-dashboard-title">{sample.title}</h2>
            <p className={styles.lede}>{sample.summary}</p>
          </div>
          <dl className={dashboard.metrics}>
            {sample.metrics.map(([label, value]) => (
              <div className={styles.workspaceCard} key={label}>
                <dt>{label}</dt>
                <dd className={dashboard.metricValue}>{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className={dashboard.workPanel} id="sample-work" aria-labelledby="sample-work-title">
          <h2 className={styles.cardTitle} id="sample-work-title">Sample work</h2>
          <ul className={dashboard.workList}>
            {sample.work.map(([label, detail, status]) => (
              <li className={dashboard.workItem} key={label}>
                <div>
                  <strong>{label}</strong>
                  <p className={styles.cardMeta}>{detail}</p>
                </div>
                <span className={dashboard.status}>{status}</span>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
