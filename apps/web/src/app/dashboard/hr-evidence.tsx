import Link from "next/link";
import type { ExecutionContext } from "@wyatt/kernel";
import { getWyatt } from "@/server/wyatt";
import * as styles from "../page.css";
import { status, workItem, workList, workPanel } from "./dashboard.css";

const evidenceStatuses = {
  requested: "Requested",
  submitted: "Submitted",
  complete: "Complete",
  needs_correction: "Needs correction",
} as const;

export async function HrEvidence({
  context,
  requestId,
}: {
  context: ExecutionContext;
  requestId?: string;
}) {
  const { onboarding } = getWyatt().modules;
  const assigned = await onboarding.listAssignedEmployeeEvidence(context, {});
  const selected = requestId !== undefined && assigned.ok && assigned.value.some((item) => item.requestId === requestId)
    ? await onboarding.getEmployeeEvidenceForReview(context, { requestId })
    : undefined;

  return (
    <section className={workPanel} aria-labelledby="hr-evidence-title" id="hr-evidence">
      <h2 className={styles.cardTitle} id="hr-evidence-title">Assigned employee paperwork</h2>
      {assigned.ok ? (
        assigned.value.length > 0 ? (
          <ul className={workList}>
            {assigned.value.map((item) => {
              const href = `/dashboard?${new URLSearchParams({ evidence: item.requestId })}#hr-evidence-detail`;
              return (
                <li className={workItem} key={item.requestId}>
                  <Link className={styles.publicHomeLink} href={href}>{item.requirement}</Link>
                  <span className={status}>{evidenceStatuses[item.status]}</span>
                </li>
              );
            })}
          </ul>
        ) : <p>No paperwork is assigned to you.</p>
      ) : <p role="alert">Wyatt could not load your assigned paperwork.</p>}
      {requestId !== undefined && (
        <section className={styles.workspaceCard} aria-labelledby="hr-evidence-detail-title" id="hr-evidence-detail">
          <h3 className={styles.cardTitle} id="hr-evidence-detail-title">Paperwork details</h3>
          {selected?.ok ? (
            <>
              <p>{selected.value.requirement}</p>
              <p>Status: {evidenceStatuses[selected.value.status]}</p>
              {selected.value.reason && <p>Correction requested: {selected.value.reason}</p>}
            </>
          ) : <p role="alert">This paperwork is unavailable.</p>}
        </section>
      )}
    </section>
  );
}
