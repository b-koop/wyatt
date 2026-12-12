"use client";

import { useActionState, useState } from "react";
import { Button } from "@wyatt/ui";
import { header } from "../page.css";
import { submitDashboardTimeAway } from "./employee-time-away-action";

export function EmployeeTimeAwayForm({
  policyReferences,
  requestKey,
}: {
  policyReferences: readonly string[];
  requestKey: string;
}) {
  const [state, action, pending] = useActionState(submitDashboardTimeAway, { requestKey, status: "ready" });

  return (
    <form className={header} action={action}>
      <h3>Request time off</h3>
      <TimeAwayFields key={state.requestKey} policyReferences={policyReferences} />
      <div><Button type="submit" disabled={pending}>{pending ? "Submitting…" : "Submit request"}</Button></div>
      {state.status === "error" && <p role="alert">{state.message}</p>}
      {state.status === "submitted" && <p role="status">Your time-off request was submitted.</p>}
    </form>
  );
}

function TimeAwayFields({ policyReferences }: { policyReferences: readonly string[] }) {
  const [policy, setPolicy] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  return (
    <>
      <label className={header}>
        Time-off policy
        <select name="policy" required value={policy} onChange={(event) => setPolicy(event.target.value)}>
          <option value="" disabled>Select a policy</option>
          {policyReferences.map((reference) => <option key={reference} value={reference}>{reference}</option>)}
        </select>
      </label>
      <label className={header}>
        Start date
        <input type="date" name="startDate" required value={startDate} onChange={(event) => setStartDate(event.target.value)} />
      </label>
      <label className={header}>
        End date
        <input type="date" name="endDate" required min={startDate || undefined} value={endDate} onChange={(event) => setEndDate(event.target.value)} />
      </label>
    </>
  );
}
