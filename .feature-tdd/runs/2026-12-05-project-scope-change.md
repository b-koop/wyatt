# Route a proposed scope change for impact review

The acceptance test first failed because `projects.proposeScopeChange` was unregistered. The project lead can now record a proposed deliverable with schedule, capacity, cost, risk, and acceptance impacts. An assigned reviewer can retrieve that proposal, and the approved baseline remains as originally agreed.

Both project scenarios passed twice with retries disabled. Two consecutive runnable service runs each passed 297 of 297 cases using the E2E accounts. Of 348 generated service cases, 38 still use placeholders and 13 are drafts with missing definitions. Projects and service type checks and both service unit tests also passed.

## Scoped Vette review

Approved in self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`. The review covered baseline integrity, routing, retries, and workspace isolation. An approved baseline and its recorded owner are required. A separate workspace-scoped record preserves the exact proposal and routes to the configured Workflow policy in the same transaction. Matching retries use the original submission and differing content conflicts. The acceptance test verifies the real Workflow assignment, all five impacts, and the denial of an out-of-workspace read.
