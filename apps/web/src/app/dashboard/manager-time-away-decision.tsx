"use client";

import { useActionState, type ReactNode } from "react";
import { Button } from "@wyatt/ui";
import { approveAssignedTimeAway } from "./manager-time-away-action";

export function ManagerTimeAwayDecision({ requestId, children }: { requestId: string; children?: ReactNode }) {
  const [state, action, pending] = useActionState(approveAssignedTimeAway, "ready");

  if (state === "approved") return <p role="status">Time-off request approved.</p>;

  return (
    <>
      {state === "unavailable" && <p role="alert">Wyatt could not approve this request. It may no longer be assigned to you.</p>}
      {children ? (
        <>
          {children}
          <form action={action}>
            <input type="hidden" name="requestId" value={requestId} />
            <Button type="submit" disabled={pending}>{pending ? "Approving…" : "Approve request"}</Button>
          </form>
        </>
      ) : state === "ready" && <p role="alert">This time-off request is unavailable.</p>}
    </>
  );
}
