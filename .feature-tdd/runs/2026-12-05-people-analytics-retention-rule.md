# Apply a documented retention rule to analytics data

The scenario first failed with `Needs implementation`. A registered analytics retention rule records the dataset purpose, policy reference, responsible owner, and retention end date. On that date, the owner can record a deletion referral or document a temporary retention exception. Both decisions record the legal basis and safeguards. An exception additionally requires a reason and a future review date. Deletion referrals record the need for separate deletion authorization.

```sh
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
pnpm api:check
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Apply a documented retention rule to analytics data' --repeat-each=2 --retries=0
```

Both type checks, all 42 workforce package tests, and both focused runs passed. The API contract check passed. Two consecutive service regression runs each passed all 275 implemented scenarios with retries disabled. BDD generation counted 60 of 335 scenarios with placeholder steps, down from 61.

The branch then incorporated `dev` via merge commit `df7c70a`. Two further service runs each passed 275 scenarios with retries disabled. The resulting service inventory has 348 scenarios, with 60 placeholder-backed cases and 13 newly added draft cases skipped for missing step definitions.

## Scoped Vette review

Approved in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`. Scope covered tenant isolation, ownership, date boundaries, and decision persistence.

- The service requires review permission and matches the designated dataset owner. The acceptance test checks an unauthorized actor, another authorized principal, and cross-organization access.
- A decision requires a due review date, legal basis, and safeguards. An exception must include a reason and a future review date. The recorded decision is readable after submission, and the test follows that exception into the next review.
- Decisions are append-only. A unique review-cycle key rejects duplicate or concurrent submissions for that cycle. The deletion referral records a disposition for further authorization.
