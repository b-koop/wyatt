# Apply an approved order change to fulfillment

The acceptance test failed before implementation because `commerce.applyApprovedCustomerOrderChange` was unregistered. The order owner can approve a pending change, and authorized delivery staff can apply it. Fulfillment can compare the revised and superseded requirements. The customer sees the effective quantity and delivery commitment, while a repeat of the original confirmation returns its original receipt.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Apply an approved order change to fulfillment|Request an order change' --repeat-each=2 --retries=0
pnpm --filter @wyatt/commerce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/service test
node scripts/check-boundaries.mjs
node scripts/run-service-e2e.mjs
```

Both focused scenarios passed twice with retries disabled. Two consecutive service regressions each passed all 288 runnable scenarios. The suite still includes 47 placeholder-backed scenarios and 13 drafts with missing steps. The commerce and service type checks, both service unit tests, the migration command, and dependency boundary checks passed.

## Scoped Vette review

Approved in self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`. Scope covered the approval boundary, stock integrity, order projections, and concurrency.

- Only the order's confirming principal with approval authority can approve the request. Application has a separate permission and checks for a recorded approval in the same workspace. The database links applied changes to that approval.
- The application locks the same offer row as confirmation, checks currently available stock, and adjusts only the difference from the effective quantity in the order transaction. The tests check a rejected oversized increase, a concurrent identical retry, and stock released by a later reduction.
- Applied revisions preserve the superseded and revised fields. An omitted date keeps the latest effective date. The history projection orders equal-time revisions consistently and filters out future revisions, while the original confirmation receipt keeps its original terms.
