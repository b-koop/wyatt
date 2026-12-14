import { randomUUID } from "node:crypto";
import type { ExecutionContext } from "@wyatt/kernel";
import { getWyatt } from "@/server/wyatt";
import * as styles from "../page.css";
import * as dashboard from "./dashboard.css";
import { EmployeeTimeAwayForm } from "./employee-time-away-form";

const statusLabels = {
  pending: "Pending review",
  approved: "Approved",
  declined: "Declined",
} as const;

export async function EmployeeTimeAway({ context }: { context: ExecutionContext }) {
  const canRead = context.principal.permissions.includes("timekeeping.time_away.read.own");
  const canSubmit = context.principal.permissions.includes("timekeeping.time_away.submit.own");
  if (!canRead && !canSubmit) return null;

  const { timekeeping } = getWyatt().modules;
  const [requests, policies] = await Promise.all([
    canRead ? timekeeping.listOwnTimeAwayRequests(context, {}) : undefined,
    canSubmit ? timekeeping.listTimeAwayPolicyReferences(context, {}) : undefined,
  ]);

  return (
    <section className={styles.workspaceCard} aria-labelledby="employee-time-away-heading">
      <h2 className={styles.cardTitle} id="employee-time-away-heading">My time off</h2>
      {requests && (!requests.ok ? (
        <p role="alert">Wyatt could not load your time-off requests.</p>
      ) : requests.value.length === 0 ? (
        <p className={styles.cardMeta}>You have no time-off requests.</p>
      ) : (
        <ul className={dashboard.workList} aria-label="My time-off requests">
          {requests.value.map((request) => (
            <li className={dashboard.workItem} key={request.id}>
              <div>
                <strong>{request.policyReference}</strong>
                <p className={styles.cardMeta}>
                  <time dateTime={request.startDate}>{request.startDate}</time>
                  {" to "}
                  <time dateTime={request.endDate}>{request.endDate}</time>
                </p>
                {request.decisionReason && <p className={styles.cardMeta}>{request.decisionReason}</p>}
              </div>
              <span className={dashboard.status}>{statusLabels[request.status]}</span>
            </li>
          ))}
        </ul>
      ))}
      {policies && (!policies.ok ? (
        <p role="alert">Wyatt could not load your workspace’s time-off policies.</p>
      ) : policies.value.length === 0 ? (
        <p className={styles.cardMeta}>No time-off policies are configured for this workspace.</p>
      ) : (
        <EmployeeTimeAwayForm policyReferences={policies.value} requestKey={randomUUID()} />
      ))}
    </section>
  );
}
