# Request a change to an accepted order

The acceptance test failed before implementation because `commerce.requestCustomerOrderChange` was unregistered. The customer can submit a requested quantity, requested delivery date, or both and receive a pending-review reference. An authorized order owner can compare the request with the original accepted terms and the fulfillment status at review time. The order and its stock reservation stay in effect while the request is pending.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Request a change to an accepted order' --repeat-each=2 --retries=0
pnpm --filter @wyatt/commerce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/service test
node scripts/check-boundaries.mjs
node scripts/run-service-e2e.mjs
```

The focused scenario passed twice with retries disabled. Two consecutive service regression runs each passed all 286 runnable scenarios. The generated suite still includes 49 placeholder-backed scenarios and 13 drafts with missing steps. Commerce and service type checks, both service unit tests, the migration command, and the dependency boundary check passed.

## Scoped Vette review

Approved in self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`. Scope covered customer and order-owner authorization, request integrity, and retries.

- The write checks the confirmed order's organization and customer principal. The review requires the original order confirmer plus the review capability. The test denies another customer, another workspace, and an unrelated reviewer who has the capability.
- The database keeps the request in a separate append-only record linked to the confirmed order by an organization-scoped foreign key. The acceptance test checks both single-field requests and a request carrying both proposed terms. The original order remains intact.
- Concurrent identical requests return one stable receipt. The same request reference cannot overwrite the order or request terms. Owner review reads the as-of fulfillment status, so a start recorded after submission is visible during review.
