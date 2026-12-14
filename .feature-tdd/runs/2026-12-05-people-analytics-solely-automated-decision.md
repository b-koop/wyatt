# Review a proposed solely automated workforce decision

The scenario first failed with `Needs implementation`. A proposal flagged as solely automated with significant effects starts in assessment-required status. A distinct legal reviewer records the jurisdiction, assessment reference, and identified restriction. A conditional assessment requires documented human review, a way for the affected person to express their view, and a way to contest the outcome. Unresolved and prohibited assessments produce a blocked status. The proposal remains group decision support and independent human review is tracked separately.

```sh
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Review a proposed solely automated workforce decision' --repeat-each=2 --retries=0
```

Both type checks, all 42 workforce package tests, and both focused runs passed. Two consecutive service regression runs each passed all 276 runnable scenarios with retries disabled. BDD generation counted 59 placeholder-backed cases and 13 draft cases with missing steps in the 348 generated service scenarios.

## Scoped Vette review

Approved in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`. Scope covered proposal eligibility, reviewer independence, tenant boundaries, and safeguard validation.

- The assessment is linked to a qualifying proposal in the active organization. The tests reject an unprivileged actor, the original submitter, and an authorized reviewer in another organization.
- The legal assessment leaves independent human review pending. The same principal cannot fill both review roles, and the assessed proposal retains its decision-support status.
- A conditional assessment with an incomplete safeguard is rejected. A recorded unresolved restriction remains blocked. The stored assessment attributes the conclusion to its reviewer rather than deriving jurisdiction rules from the score.
