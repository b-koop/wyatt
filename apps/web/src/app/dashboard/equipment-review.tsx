import Link from "next/link";
import type { ExecutionContext } from "@wyatt/kernel";
import { getWyatt } from "@/server/wyatt";
import * as styles from "../page.css";
import { status, workItem, workList, workPanel } from "./dashboard.css";

export async function EquipmentReview({ context, requestId }: {
  context: ExecutionContext;
  requestId?: string;
}) {
  const { procurement } = getWyatt().modules;
  const [queue, selected] = await Promise.all([
    procurement.getAssignedBusinessNeedRequestQueue(context, {}),
    requestId ? procurement.getAssignedBusinessNeedRequest(context, { requestId }) : undefined,
  ]);

  return (
    <section className={workPanel} aria-labelledby="equipment-review-heading">
      <h2 className={styles.cardTitle} id="equipment-review-heading">Equipment approval queue</h2>
      {!queue.ok ? <p role="alert">Wyatt could not load your assigned equipment requests.</p>
        : queue.value.length === 0 ? <p>No equipment requests are awaiting your review.</p>
        : (
          <ul className={workList}>
            {queue.value.map((item) => (
              <li className={workItem} key={item.id}>
                <Link className={styles.publicHomeLink} href={`/dashboard?${new URLSearchParams({ equipment: item.id })}#equipment-details`}>
                  {item.quantity} × {item.item}
                </Link>
                <span className={status}>Awaiting approval</span>
              </li>
            ))}
          </ul>
        )}
      {requestId && (
        <section className={styles.workspaceCard} id="equipment-details" aria-labelledby="equipment-details-heading">
          <h3 className={styles.cardTitle} id="equipment-details-heading">Equipment request details</h3>
          {selected?.ok ? (
            <>
              <p>{selected.value.quantity} × {selected.value.item}</p>
              {selected.value.requestingTeam && <p>Requesting team: {selected.value.requestingTeam}</p>}
              <p>Work site: {selected.value.workSite}</p>
              <p>{selected.value.purpose}</p>
              <p>Decision pending</p>
            </>
          ) : <p role="alert">This equipment request is unavailable.</p>}
        </section>
      )}
    </section>
  );
}
