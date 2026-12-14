# Escalate a risk beyond the project lead's authority

The acceptance scenario first failed because `projects.recordProjectRisk` was unregistered. The project lead can now record the exposure, tolerance, decision authority, impact, owner, and requested decision. A recorded risk above either limit can be escalated to the governance role configured in Workflow.

Both focused runs passed with retries disabled. They verify that a risk within both limits stays out of governance review, concurrent escalation retries preserve the same request, and a reviewer in another workspace cannot retrieve the risk. The risk stays open during review. After Workflow records an authorized decision, the review includes the outcome and reason.

## Scoped Vette review

Approved in self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`. The review covered workspace isolation, project-lead authority, routing, retries, and disposition. The proposal remains in the project domain, while the workspace-scoped Workflow request supplies the final disposition. Escalation and request creation happen inside the same transaction. The generic request operation reserves this action for the project module, and Workflow checks the governance assignment and rejects self-approval.

Two consecutive service regression runs passed all 299 runnable cases with retries disabled. Of the 348 generated service cases, 36 use placeholder steps and 13 are drafts with missing definitions. Projects and service type checks, service unit tests, and the dependency boundary check passed. The boundary check now excludes generated Next.js output after those artifacts caused the scanner to run out of memory. The next budget-exception scenario still reports the expected `Needs implementation` failure.

The subsequent hosted run passed build and unit tests, 299 service scenarios, and 16 browser scenarios. The two browser failures were the expected contractor reminder placeholders. [Playwright reports, traces, and browser videos](https://github.com/nivoset/wyatt/actions/runs/47540778465/artifacts/15941790696)
