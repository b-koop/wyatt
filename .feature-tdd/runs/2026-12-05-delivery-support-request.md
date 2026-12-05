# Submit a support request about a delivery

The focused test failed before implementation because the support owner assignment operation was unregistered. An order's original sales confirmer with assignment authority can now designate an initial support owner. For a confirmed order with that assignment, the customer can submit a message and receive an open request reference. The assigned owner can retrieve the message, order reference, and submission time.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Submit a support request about a delivery' --repeat-each=2 --retries=0
pnpm --filter @wyatt/commerce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/service test
node scripts/check-boundaries.mjs
node scripts/run-service-e2e.mjs
```

The focused scenario passed twice with retries disabled. Two consecutive service regression runs each passed all 291 runnable scenarios. The suite still includes 44 placeholder-backed scenarios and 13 drafts with missing steps. Commerce and service type checks, both service unit tests, the migration command, and dependency boundary checks passed.

## Scoped Vette review

Approved in self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`. Scope covered assignment authority, customer ownership, assigned-owner reads, tenant isolation, and retries.

- The assignment requires both a capability and the original confirmer's identity. Request submission looks up the configured assignee on the server. The customer supplies an order reference and message, and the receipt omits the private assignee identity.
- The write verifies the order belongs to the customer and organization. The read requires the review capability and the assigned owner's identity. Composite foreign keys and forced row-level security preserve those boundaries.
- The focused scenario uses a real recorded delivery exception. It checks the unrouted order outcome, an identical assignment retry, a conflicting assignment, two concurrent submissions, a conflicting message, and preservation of a multiline message.

## Hosted verification

Two hosted runs of PR #5 head `d98194364ead4e49f3f5e7bb05a71b3f029a76cd` passed build and unit checks, all 19 browser scenarios, and all 291 runnable service scenarios.

- [Pull request run and artifacts](https://github.com/nivoset/wyatt/actions/runs/47534338721)
- [Push run and artifacts](https://github.com/nivoset/wyatt/actions/runs/47534336095)
