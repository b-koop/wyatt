# Address a missed objective deadline

The scenario first failed with `Needs implementation`. The current reporting manager can record that an objective missed its deadline after the due date has passed. The outcome preserves the objective's original deadline and stores context and changed priorities in distinct fields.

```sh
pnpm --filter @wyatt/talent typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/talent test
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Address a missed objective deadline' --repeat-each=2 --retries=0
node scripts/run-service-e2e.mjs
```

Both type checks, all 40 talent package tests, and both focused runs passed. Two consecutive service regression runs each passed all 279 runnable scenarios with retries disabled. BDD generation counted 56 placeholder-backed cases and 13 draft cases with missing steps among 348 generated service scenarios.

## Scoped Vette review

Approved in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`. Scope covered record authorization, the deadline boundary, and retries.

- The outcome requires operation permission and the effective reporting relationship. The acceptance test rejects another principal with the same operation permission.
- The database derives the recorded deadline from the worker's objective and checks that it has passed. The original objective's due date remains visible on a later read.
- A single outcome per organization and objective allows an identical retry to return the stored record. A conflicting retry cannot overwrite the original context, priorities, author, or time.
