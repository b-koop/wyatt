# Escalate an unresolved support request

The focused test first failed because `commerce.recordDeliverySupportResponseCommitment` was unregistered. An assigned support owner can now record a response deadline, designate an escalation reviewer, and set the interval for the next update. The customer can read the original response commitment and request escalation once the deadline passes. The escalation receipt contains the status and the next-update time. The designated reviewer with review authority can read the escalation.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Escalate an unresolved support request|Submit a support request about a delivery' --repeat-each=2 --retries=0
pnpm --filter @wyatt/commerce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/service test
node scripts/check-boundaries.mjs
node scripts/run-service-e2e.mjs
```

The two focused scenarios passed twice each with retries disabled. Two consecutive service regression runs each passed all 292 runnable scenarios. The suite still includes 43 placeholder-backed scenarios and 13 drafts with missing steps. Commerce and service type checks, both service unit tests, the migration command, and the dependency boundary check passed.

## Scoped Vette review

Approved in self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`. Scope covered response timing, tenant and principal boundaries, routing, and repeat submissions.

- The assigned support owner supplies the response commitment and reviewer. Customer reads and writes are scoped to their own request. Reviewer access requires the designated principal and the escalation-review capability. The customer receipt carries timing and status fields without exposing the reviewer or internal routing.
- The escalation needs a recorded commitment and an elapsed deadline. Tests check the exact deadline, cross-workspace and cross-customer denials, and a backdated retry after a later escalation has already been recorded.
- The organization-scoped request key preserves one escalation. The persisted expectation uses the configured interval and the first escalation time. Concurrent and later retries return the same time. A conflicting commitment retry cannot replace the original timing or routing.

## Hosted verification

Two hosted runs of PR #5 head `4f38fa519b900c986ae633aaa10710657060d35e` passed build and unit checks, all 19 browser scenarios, and all 292 runnable service scenarios.

- [Pull request run and artifacts](https://github.com/nivoset/wyatt/actions/runs/47534985490)
- [Push run and artifacts](https://github.com/nivoset/wyatt/actions/runs/47534979658)
