# Request review before using a report to make a consequential decision

The scenario first failed with `Needs implementation`. A manager can submit a proposal with the report's scope, limitations, and declared source. The proposal starts with human and legal review pending. An independently authorized reviewer can retrieve that context and see which safeguards need review. Both source types flag discrimination review. A declared automated score also flags automated-decision review. The safeguards are review prompts and the proposal remains decision support.

```sh
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
pnpm api:check
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Request review before using a report to make a consequential decision' --repeat-each=2 --retries=0
```

Both type checks and all 42 workforce package tests passed. The API contract check passed. Both focused runs passed. Two consecutive service regression runs each passed all 272 implemented scenarios with retries disabled. BDD generation counted 63 of 335 scenarios with placeholder steps, down from 64.

## Scoped Vette review

Approved in a self-review of the manager submission, reviewer read, authorization, and migration using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The submitter needs presentation permission. Reviewer access needs a distinct principal with human or legal review permission in the active organization. An authorized reviewer in another organization receives the same empty result as a missing report.
- Scope and limitations must be present. PostgreSQL stores the normalized context alongside the proposal. A conflicting retry cannot change the source or review context.
- Existing proposals can have null review context and retain the existing response shape. The service tests check the two source types and the permissions, and the broader regression runs include the original aggregate trend scenario.
