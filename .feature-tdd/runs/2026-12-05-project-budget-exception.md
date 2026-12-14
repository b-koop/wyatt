# Decide a budget exception before further commitment

The acceptance test first failed because `projects.requestBudgetException` was unregistered. The project lead can now submit forecast and proposed budget amounts against an approved baseline. Workflow routes the immutable exception to the configured budget approver. The lead can see the approval decision, rationale, amount, and effective date.

Both focused Playwright runs passed with retries disabled. The test verifies matching retries, conflicting terms, a forecast already covered by the baseline, and the denial of self-approval. A historical read sees a pending exception before the decision was recorded. An approved, future-dated exception displays the approved amount and exposes it as effective funding once that date arrives. Rejected and pending exceptions have no approved or effective funding.

## Scoped Vette review

Approved in self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`. Scope covered financial integrity, authorization, isolation, and date handling. Amounts are integer minor units in the baseline currency, and Workspace Workflow approves the stored terms. The request and approval routing are committed together. The funding read requires both an authorized decision recorded by the read time and an effective date reached in UTC. Workflow and service unit tests, Projects and Workflow type checks, service type checks, and dependency boundaries passed.

Two consecutive service regression runs on the final implementation each passed all 300 runnable cases with retries disabled. Of the 348 generated service cases, 35 use placeholder steps and 13 are drafts with missing definitions. The next milestone-review scenario reproduced the expected `Needs implementation` failure.

The subsequent hosted run passed build and unit tests, 300 service cases, and 16 browser cases. The two browser failures were the expected contractor reminder placeholders. [Playwright reports, traces, and browser videos](https://github.com/nivoset/wyatt/actions/runs/47541435198/artifacts/15942050596)
