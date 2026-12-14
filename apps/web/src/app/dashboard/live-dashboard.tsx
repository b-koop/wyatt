import Link from "next/link";
import type { OrganizationId } from "@wyatt/kernel";
import { createWorkspaceExecutionContext, getWorkspaceAccount } from "@/server/workspace-auth";
import { resolveDashboardPermissions } from "@/server/workspace-dashboard-context";
import { getWyatt } from "@/server/wyatt";
import * as styles from "../page.css";
import { WorkspaceNavigation } from "../workspace-frame";
import * as frame from "../workspace-frame.css";
import * as dashboard from "./dashboard.css";
import { ContractorWork } from "./contractor-work";
import { EmployeeTimeAway } from "./employee-time-away";
import { HrEvidence } from "./hr-evidence";
import { EquipmentReview } from "./equipment-review";
import { ManagerTimeAway } from "./manager-time-away";
import { ContractorDocumentReviews } from "./contractor-document-reviews";

export async function LiveDashboard({
  organizationId,
  requestHeaders,
  evidenceRequestId,
  equipmentRequestId,
  timeAwayRequestId,
  documentReviewId,
}: {
  organizationId: OrganizationId;
  requestHeaders: Headers;
  evidenceRequestId?: string;
  equipmentRequestId?: string;
  timeAwayRequestId?: string;
  documentReviewId?: string;
}) {
  const account = await getWorkspaceAccount(requestHeaders);
  if (!account) {
    return (
      <main className={styles.main}>
        <h1>Sign in required</h1>
        <Link href="/login">Sign in</Link>
      </main>
    );
  }
  if (!account.emailVerified) {
    return <main className={styles.main}><h1>Verify your contact email</h1></main>;
  }

  const context = await resolveDashboardPermissions(createWorkspaceExecutionContext(organizationId, account.principal));
  const { organization, access, workforce, onboarding } = getWyatt().modules;
  const [workspace, contractor, employee] = await Promise.all([
    organization.getWorkspace(context, {}),
    access.getContractorMembership(context, {}),
    workforce.getOwnEmployeeProfile(context, {}),
  ]);

  if (!workspace.ok && !contractor.ok && !employee.ok) {
    return (
      <main className={styles.main}>
        <h1>Workspace access unavailable</h1>
        <p>Wyatt could not verify your access to this dashboard.</p>
      </main>
    );
  }

  const canViewTimeAway = context.principal.permissions.includes("timekeeping.time_away.read.own");
  const canReviewEvidence = context.principal.permissions.includes("onboarding.employee.evidence.review");
  const canDecideAssignedTimeAway = context.principal.permissions.includes("timekeeping.time_away.assigned.decide");
  const canReadAssignedEquipment = context.principal.permissions.includes("procurement.request.read_assigned");
  const contractorOnboarding = contractor.ok ? await onboarding.listOwnContractorOnboardings(context, {}) : undefined;

  return (
    <div className={frame.shell}>
      <WorkspaceNavigation navigationLabel="Dashboard navigation" navigation={
        <>
          <a className={frame.navLink} href="#dashboard-overview">Overview</a>
          {contractor.ok && <Link className={frame.navLink} href="/onboarding/contractor">Onboarding</Link>}
          {workspace.ok && <Link className={frame.navLink} href="/settings/workspace-roles">Workspace roles</Link>}
          <Link className={frame.navLink} href="/settings/connected-accounts">Connected accounts</Link>
        </>
      } />
      <main className={dashboard.main} id="dashboard-overview">
        <header className={styles.header}>
          <h1 className={styles.title}>{workspace.ok ? workspace.value.name : "My dashboard"}</h1>
        </header>
        {workspace.ok && (
          <section className={styles.workspaceCard} aria-labelledby="workspace-details-title">
            <h2 className={styles.cardTitle} id="workspace-details-title">Workspace details</h2>
            <p className={styles.cardMeta}>Primary operating jurisdiction: {workspace.value.primaryOperatingJurisdiction}</p>
            <Link className={styles.publicHomeLink} href="/">Open workspace overview</Link>
          </section>
        )}
        {employee.ok && (
          <section className={styles.workspaceCard} aria-labelledby="work-profile-title">
            <h2 className={styles.cardTitle} id="work-profile-title">My work profile</h2>
            <p className={styles.cardMeta}>{employee.value.jobTitle}</p>
            {employee.value.workLocation && <p className={styles.cardMeta}>{employee.value.workLocation}</p>}
          </section>
        )}
        {employee.ok && canViewTimeAway && <EmployeeTimeAway context={context} />}
        {employee.ok && canReviewEvidence && <HrEvidence context={context} requestId={evidenceRequestId} />}
        {canReadAssignedEquipment && <EquipmentReview context={context} requestId={equipmentRequestId} />}
        {canDecideAssignedTimeAway && <ManagerTimeAway context={context} requestId={timeAwayRequestId} />}
        {contractor.ok && <ContractorDocumentReviews context={context} reviewId={documentReviewId} />}
        {contractor.ok && contractorOnboarding && (
          <ContractorWork membership={contractor.value} onboarding={contractorOnboarding} />
        )}
      </main>
    </div>
  );
}
