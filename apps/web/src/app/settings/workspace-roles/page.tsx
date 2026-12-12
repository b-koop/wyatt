import Link from "next/link";
import { Suspense } from "react";
import { getWyatt } from "@/server/wyatt";
import { WorkspaceNavigation } from "../../workspace-frame";
import * as frame from "../../workspace-frame.css";
import * as page from "../../page.css";
import * as dashboard from "../../dashboard/dashboard.css";
import { getRoleSetupContext } from "./role-context";
import { grantRole, revokeRole } from "./role-actions";
import { roleFeedback, roleOptions } from "./role-copy";
import * as styles from "./workspace-roles.css";

type Search = Promise<{ status?: string | string[] }>;

const grantDate = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });

export default function WorkspaceRolesPage({ searchParams }: { searchParams: Search }) {
  return (
    <Suspense fallback={<main className={page.main} aria-busy="true">Loading workspace roles…</main>}>
      <WorkspaceRolesContent searchParams={searchParams} />
    </Suspense>
  );
}

async function WorkspaceRolesContent({ searchParams }: { searchParams: Search }) {
  const setup = await getRoleSetupContext();
  if (setup.kind === "signed-out") {
    return (
      <main className={page.main}>
        <h1>Sign in required</h1>
        <Link href="/login">Sign in</Link>
      </main>
    );
  }
  if (setup.kind === "unverified") {
    return <main className={page.main}><h1>Verify your contact email</h1></main>;
  }

  const assignments = await getWyatt().modules.access.listWorkspaceRoleAssignments(setup.context, {});
  if (!assignments.ok) {
    return (
      <main className={page.main}>
        <h1>Workspace roles unavailable</h1>
        <p>Wyatt could not verify access to role setup in this workspace.</p>
        <Link href="/">Return to workspace</Link>
      </main>
    );
  }

  const { status } = await searchParams;
  const feedback = typeof status === "string"
    ? Object.entries(roleFeedback).find(([key]) => key === status)?.[1]
    : undefined;

  return (
    <div className={frame.shell}>
      <WorkspaceNavigation navigationLabel="Workspace navigation" navigation={
        <>
          <Link className={frame.navLink} href="/">Workspace overview</Link>
          <Link className={frame.navLink} href="/dashboard">Dashboard</Link>
        </>
      } />
      <main className={dashboard.main}>
        <header className={page.header}>
          <h1 className={page.title}>Workspace roles</h1>
          <p className={page.lede}>Manage dashboard access for accounts already linked to this workspace.</p>
        </header>

        {feedback && <p role={feedback.type === "error" ? "alert" : "status"} className={styles.feedback}>{feedback.text}</p>}

        <section className={dashboard.workPanel} aria-labelledby="grant-role-heading">
          <h2 className={page.cardTitle} id="grant-role-heading">Grant a role</h2>
          <p className={page.cardMeta} id="role-scope">Employees can work with their own time-off requests. HR reviewers can access assigned paperwork. Line managers can decide assigned time-off requests. Equipment reviewers can open assigned requests.</p>
          <form className={styles.grantForm} action={grantRole}>
            <label className={styles.field}>
              Linked workforce account ID
              <input className={styles.control} name="targetPrincipalId" maxLength={255} required autoComplete="off" />
            </label>
            <label className={styles.field}>
              Role
              <select className={styles.control} name="roleId" defaultValue="" aria-describedby="role-scope" required>
                <option value="" disabled>Select a role</option>
                {roleOptions.map((role) => <option value={role.id} key={role.id}>{role.label}</option>)}
              </select>
            </label>
            <button className={dashboard.signOut} type="submit">Grant role</button>
          </form>
        </section>

        <section className={dashboard.workPanel} aria-labelledby="assignments-heading">
          <h2 className={page.cardTitle} id="assignments-heading">Active assignments</h2>
          {assignments.value.length === 0 && <p className={page.cardMeta}>No roles have been granted.</p>}
          <ul className={dashboard.workList}>
            {assignments.value.map((assignment) => {
              const label = roleOptions.find(({ id }) => id === assignment.roleId)?.label ?? assignment.roleId;
              return (
                <li className={dashboard.workItem} key={`${assignment.targetPrincipalId}:${assignment.roleId}`}>
                  <div className={styles.assignmentDetails}>
                    <strong>{label}</strong>
                    <p className={page.cardMeta}>{assignment.targetPrincipalId}</p>
                    <p className={page.cardMeta}>
                      Granted on <time dateTime={assignment.grantedAt.toISOString()}>{grantDate.format(assignment.grantedAt)}</time> by {assignment.grantedBy}
                    </p>
                  </div>
                  <form action={revokeRole}>
                    <input type="hidden" name="targetPrincipalId" value={assignment.targetPrincipalId} />
                    <input type="hidden" name="roleId" value={assignment.roleId} />
                    <button className={dashboard.signOut} type="submit" aria-label={`Revoke ${label} from ${assignment.targetPrincipalId}`}>Revoke</button>
                  </form>
                </li>
              );
            })}
          </ul>
        </section>
      </main>
    </div>
  );
}
