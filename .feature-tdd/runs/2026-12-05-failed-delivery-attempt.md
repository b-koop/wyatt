# Report a failed delivery attempt

The focused acceptance test failed before implementation because `commerce.recordFailedDeliveryAttempt` was unregistered. Authorized delivery staff can now record a failed attempt against a confirmed order, with the reported reason and next action. A customer reads the failed delivery status and the original agreed terms. Authorized fulfillment reviewers can read the attempt details.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Report a failed delivery attempt' --repeat-each=2 --retries=0
pnpm --filter @wyatt/commerce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/service test
node scripts/check-boundaries.mjs
node scripts/run-service-e2e.mjs
```

The focused scenario passed twice, and two consecutive regression runs each passed all 285 runnable service scenarios with retries disabled. Commerce and service type checks, both service unit tests, the migration command, and the dependency boundary check passed. The generated suite still contains 50 placeholder-backed scenarios and 13 drafts with missing steps.

## Scoped Vette review

Approved in self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`. The review covered authorization, append-only persistence, retries, and customer-facing status.

- Recording and reviewing attempt details require separate permissions. The test checks a customer denial and cross-workspace denial. The customer order read projects only the status and the existing order details.
- The database scopes attempts to the organization and the confirmed order. Separate attempt references can coexist. The original report time stays fixed, and a read before the report still shows the earlier fulfillment status.
- A unique attempt reference and the idempotent write preserve identical retries without overwriting a conflicting reason or next action. The date, quantity, and price commitment stay attached to the original offer.

## Hosted verification

Two hosted runs of PR #5 head `f238108b49f8c6f1304a1b7cf6c75ec411a4beb3` passed build and unit checks, all 19 browser scenarios, and all 285 runnable service scenarios.

- [Pull request run and artifacts](https://github.com/nivoset/wyatt/actions/runs/47531447679)
- [Push run and artifacts](https://github.com/nivoset/wyatt/actions/runs/47531443089)
