# Decline an order when supply or capacity is unavailable

The acceptance test failed because `commerce.checkOrderAvailability` was unregistered. Sales can now check the selected offer, requested quantity, and date. The service returns either eligibility for confirmation or an unavailable outcome with a reason. When it finds a qualifying alternative, it identifies it as an option with its own terms. An availability check creates no order and takes no stock reservation.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Decline an order when supply or capacity is unavailable' --repeat-each=2 --retries=0
pnpm --filter @wyatt/commerce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/service test
node scripts/check-boundaries.mjs
node scripts/run-service-e2e.mjs
```

The focused scenario passed twice with retries disabled. Two consecutive service regression runs each passed all 290 runnable scenarios. The suite still includes 45 placeholder-backed scenarios and 13 drafts with missing steps. Commerce and service type checks, both service unit tests, and dependency boundary checks passed.

## Scoped Vette review

Approved in self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`. Scope covered sales authorization, tenant isolation, provisional terms, and the reservation boundary.

- The check uses sales confirmation authority and reads only the selected workspace. Tests reject an unauthorized customer and a sales user operating in another workspace.
- The selected offer terms and alternative are read in one database statement. Alternatives match the selected offer's product name and currency, have sufficient stock, and meet the requested timing. The response explicitly marks the alternative as an option and includes its price and date. The test excludes an earlier offer for a different product.
- The availability read never reserves stock. The original confirmation fails when stock is insufficient. The alternative can still be explicitly confirmed for its full available quantity. After that confirmation, a fresh check drops the exhausted option. The date-mismatch path reports its own reason.

## Hosted verification

Two hosted runs of PR #5 head `9010833373cce5959c4dd7d31a0c4f94cb2f06e7` passed build and unit checks, all 19 browser scenarios, and all 290 runnable service scenarios.

- [Pull request run and artifacts](https://github.com/nivoset/wyatt/actions/runs/47533773243)
- [Push run and artifacts](https://github.com/nivoset/wyatt/actions/runs/47533767616)
