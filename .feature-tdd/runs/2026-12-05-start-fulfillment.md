# Start fulfillment for a confirmed order

The acceptance test failed before implementation because `commerce.startOrderFulfillment` was unregistered. The delivery team can now start fulfillment for an existing confirmed order. The fulfillment view preserves the original product, quantity, and delivery commitment. Customer and fulfillment reads reflect the recorded start.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Start fulfillment for a confirmed order' --repeat-each=2 --retries=0
pnpm --filter @wyatt/commerce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/service test
node scripts/check-boundaries.mjs
node scripts/run-service-e2e.mjs
```

The focused scenario passed twice, and two consecutive regression runs each passed all 283 runnable service scenarios with retries disabled. Commerce and service type checks, both service unit tests, and the dependency boundary check passed. The service suite still contains 52 placeholder-backed scenarios and 13 drafts with missing steps.

## Scoped Vette review

Approved in self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`. Review scope covered authorization, data integrity, and retry behavior.

- The start command has a dedicated permission. A customer and a fulfillment reader cannot mutate status. The test rejects unknown and cross-workspace orders, including calls made before confirmation.
- The start record has a tenant-scoped foreign key, forced row-level security, and database-enforced uniqueness per accepted order. The application role can read or insert the event. The original order and offer terms stay intact.
- Concurrent and later retries accept the existing start without rewriting it. Reads use the start time to derive status, so earlier reads still show the order as confirmed. The original confirmation receipt retains its original status.

## Hosted verification

PR #5 head `f8543f1649e361aa6a65695b12e944bc3537dd0d` includes this scenario and the browser navigation synchronization. Two hosted runs of that revision passed build and unit checks, all 19 browser scenarios, and all 283 implemented service scenarios.

- [Pull request run and artifacts](https://github.com/nivoset/wyatt/actions/runs/47530394825)
- [Push run and artifacts](https://github.com/nivoset/wyatt/actions/runs/47530389868)
