import Link from "next/link";
import type { ExecutionContext } from "@wyatt/kernel";
import { getWyatt } from "@/server/wyatt";
import * as styles from "../page.css";
import { status, workItem, workList, workPanel } from "./dashboard.css";
import { ManagerTimeAwayDecision } from "./manager-time-away-decision";

export async function ManagerTimeAway({ context, requestId }: {
  context: ExecutionContext;
  requestId?: string;
}) {
  const assigned = await getWyatt().modules.timekeeping.listAssignedPendingTimeAwayRequests(context, {});
  const selected = requestId && assigned.ok ? assigned.value.find((item) => item.id === requestId) : undefined;

  return (
    <section className={workPanel} id="team-time-away" aria-labelledby="team-time-away-heading">
      <h2 className={styles.cardTitle} id="team-time-away-heading">Assigned time-off requests</h2>
      {!assigned.ok ? <p role="alert">Wyatt could not load your assigned time-off requests.</p>
        : assigned.value.length === 0 ? <p>No time-off requests are awaiting your decision.</p>
        : (
          <ul className={workList}>
            {assigned.value.map((item) => (
              <li className={workItem} key={item.id}>
                <Link className={styles.publicHomeLink} href={`/dashboard?${new URLSearchParams({ timeAway: item.id })}#time-away-details`}>
                  Time off: {item.startDate} to {item.endDate}
                </Link>
                <span className={status}>Pending</span>
              </li>
            ))}
          </ul>
        )}
      {requestId && (
        <section className={styles.workspaceCard} id="time-away-details" aria-labelledby="time-away-details-heading">
          <h3 className={styles.cardTitle} id="time-away-details-heading">Time-off request details</h3>
          <ManagerTimeAwayDecision key={requestId} requestId={requestId}>
            {selected && (
              <>
                <p>Dates: {selected.startDate} to {selected.endDate}</p>
                <p>Policy: {selected.policyReference}</p>
              </>
            )}
          </ManagerTimeAwayDecision>
        </section>
      )}
    </section>
  );
}
