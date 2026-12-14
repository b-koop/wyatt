# Report an unavailable supply or delivery capacity

The focused acceptance test failed before implementation because the capacity review operation was unregistered. A delivery user can now report the constraint and optionally record a proposed delivery date. The original sales confirmer serves as the order owner for this workflow. An authorized owner sees the pending customer review flag, reason, agreed delivery date, and any proposed date. The customer and fulfillment reads continue to show the agreed commitment.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Report an unavailable supply or delivery capacity' --repeat-each=2 --retries=0
pnpm --filter @wyatt/commerce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/service test
node scripts/check-boundaries.mjs
node scripts/run-service-e2e.mjs
```

The focused scenario passed twice with retries disabled. Two consecutive regression runs each passed all 284 runnable service scenarios. The generated suite still includes 51 placeholder-backed scenarios and 13 drafts with missing steps. Commerce and service type checks, both service unit tests, the migration command, and the dependency boundary check passed.

## Scoped Vette review

Approved in self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`. Scope covered order ownership, the distinction between proposed and agreed dates, tenant isolation, and retries.

- Report authority and review authority are distinct. The owner query checks the original confirming principal and the workspace. The test rejects a second reviewer with the same capability and a request from a different workspace.
- The tenant-scoped foreign key ties the report to an existing confirmed order. A date proposal is stored in the report. The review reads the agreed date from the original offer. Customer and fulfillment reads verify that the proposal cannot become the commitment through reporting.
- The primary key admits one report for the order. Concurrent identical reports return success once the same content is recorded. A changed proposal cannot overwrite that record. Invalid dates are rejected before persistence.

## Hosted verification

Two hosted runs of PR #5 head `1dc6c4bb4a64800a90896581d8c6ad057cda35b3` passed build and unit checks, the 19 browser scenarios, and the 284 runnable service scenarios.

- [Pull request run and artifacts](https://github.com/nivoset/wyatt/actions/runs/47530963645)
- [Push run and artifacts](https://github.com/nivoset/wyatt/actions/runs/47530958077)
