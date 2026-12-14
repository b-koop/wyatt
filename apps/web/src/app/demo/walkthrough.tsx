"use client";

import { useState } from "react";
import { Button } from "@wyatt/ui";
import * as styles from "./demo.css";

const roles = ["Employee", "Manager", "HR reviewer", "Equipment reviewer", "Contractor"] as const;
type Role = (typeof roles)[number];
type RequestStatus = "Not submitted" | "Awaiting review" | "Approved";

const examples = {
  "HR reviewer": {
    title: "New starter paperwork",
    description: "Avery's paperwork is assigned to you. See what Avery has sent and what still needs attention.",
    facts: [["Identity document", "Submitted"], ["Emergency contact", "Still needed"]],
  },
  "Equipment reviewer": {
    title: "Two laptops for Field Services",
    description: "The team needs laptops for two new starters. Review what they asked for before a decision is made.",
    facts: [["Requested by", "Field Services"], ["Decision", "Awaiting approval"]],
  },
  Contractor: {
    title: "Review your engagement documents",
    description: "Your checklist shows the documents assigned to you and the instructions for reviewing them.",
    facts: [["Task", "Review scope of work and payment terms"], ["Checklist", "Still outstanding"]],
  },
} as const;

export function DemoWalkthrough() {
  const [role, setRole] = useState<Role>("Employee");
  const [status, setStatus] = useState<RequestStatus>("Not submitted");
  const timeOff = role === "Employee" || role === "Manager";
  const example = timeOff ? null : examples[role];
  const manager = role === "Manager";
  const description = manager
    ? "The assigned manager reviews the request and makes the decision."
    : "You’re Sam, an employee taking two days off. Follow your request from submission to decision.";

  return (
    <section className={styles.walkthrough} aria-label="Harbor Works demo">
      <div className={styles.topline}>
        <div>
          <strong>Harbor Works</strong>
          <p className={styles.caption}>Fictional workspace</p>
        </div>
        <Button type="button" tone="secondary" onClick={() => { setRole("Employee"); setStatus("Not submitted"); }}>
          Restart demo
        </Button>
      </div>
      <div className={styles.roles} role="group" aria-label="View as">
        {roles.map((item) => (
          <button className={styles.role} type="button" key={item} aria-pressed={role === item} onClick={() => setRole(item)}>
            {item}
          </button>
        ))}
      </div>
      <div className={styles.content}>
        <section className={styles.card} aria-labelledby="demo-work-title">
          <h2 id="demo-work-title">{example?.title ?? (manager ? "Team time-off requests" : "Your time-off request")}</h2>
          <p>{example?.description ?? description}</p>
          <dl className={styles.facts}>
            {(example?.facts ?? [["Employee", "Sam Rivera"], ["Dates", "April 12–13"], ["Type", "Paid time off"]]).map(([label, value]) => (
              <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
            ))}
          </dl>
          {timeOff && (
            <div className={styles.actions}>
              {!manager && status === "Not submitted" && (
                <Button type="button" onClick={() => setStatus("Awaiting review")}>Submit sample request</Button>
              )}
              {!manager && status === "Awaiting review" && (
                <Button type="button" onClick={() => setRole("Manager")}>Switch to manager view</Button>
              )}
              {manager && status === "Not submitted" && (
                <Button type="button" tone="secondary" onClick={() => setRole("Employee")}>Open employee view</Button>
              )}
              {manager && status === "Awaiting review" && (
                <Button type="button" onClick={() => setStatus("Approved")}>Approve sample request</Button>
              )}
              {manager && status === "Approved" && (
                <Button type="button" tone="secondary" onClick={() => setRole("Employee")}>See what Sam sees</Button>
              )}
            </div>
          )}
        </section>
        <aside className={styles.context} aria-labelledby="demo-status-title">
          <h2 id="demo-status-title">Time-off request status</h2>
          <p className={styles.status} role="status">{status}</p>
          <p>{status === "Not submitted" ? "Sam submits the request from the employee view."
            : status === "Awaiting review" ? "The request is waiting for the assigned manager."
              : "The manager approved the request. Sam can see the decision."}</p>
        </aside>
      </div>
    </section>
  );
}
