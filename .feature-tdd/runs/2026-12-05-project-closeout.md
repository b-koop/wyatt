# Close a project after accepted deliverables with recorded handoffs

The acceptance scenario first failed because `projects.acceptProjectDeliverable` was unregistered. The assigned project lead can now close an approved project after each required deliverable has recorded acceptance. The closeout stores the outcome, final cost in the approved plan's currency, reported unresolved risks, and operational handoffs. Each reported item carries an owner and a disposition.

Both focused Playwright runs passed with retries disabled. They cover a blocked closeout while acceptance is missing, an invalid handoff, immutable reporting, concurrent matching retries, historical views, and workspace isolation.

## Scoped Vette review

Approved in self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`. Scope covered authorization, required acceptance, financial data, closure integrity, and chronology. Accepting deliverables requires its own permission. Only the project lead can close the project, and the checklist comes from the approved plan. Acceptances and closeouts are append-only. A record cannot appear in a historical review before it was written.

Two consecutive service regression runs passed all 302 runnable cases with retries disabled. Of the 348 generated service cases, 33 use placeholder steps and 13 are drafts with missing definitions. Projects and service type checks, service unit tests, and dependency boundaries passed. The next project asset assignment scenario reproduced the expected `Needs implementation` failure.

The subsequent hosted run passed build and unit tests, 302 service cases, and 16 browser cases. The two browser failures were the expected contractor reminder placeholders. [Playwright reports, traces, and browser videos](https://github.com/nivoset/wyatt/actions/runs/47542423544/artifacts/15942521688)
