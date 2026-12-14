# Review an accepted order

The acceptance test first failed at an unimplemented step. The new steps confirm an order through the existing commerce service, use the reference returned in the confirmation, and record the start of fulfillment. The customer's subsequent lookup returns the agreed product, quantity, price, currency, delivery date, and latest fulfillment status. Another customer with the same lookup permission, or a request from another workspace, cannot read the order.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Review an accepted order' --repeat-each=2 --retries=0
node scripts/run-service-e2e.mjs
```

The focused scenario passed twice with retries disabled. Two consecutive service regression runs each passed all 289 runnable scenarios. The suite still contains 46 placeholder-backed scenarios and 13 drafts with missing steps.

## Scoped Vette review

Approved in self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`. The review covered whether the scenario checks the actual receipt and customer-visible result, along with tenant isolation and the timing of status changes. The scenario uses the customer-facing service operation and compares its full result. An earlier read still reports the order as confirmed. The acceptance step change requires no additional production operation.

## Hosted verification

Two hosted runs of PR #5 head `97f0f9bd82f7f47706c6392dbc0b0f80b797394c` passed build and unit checks, all 19 browser scenarios, and all 289 runnable service scenarios.

- [Pull request run and artifacts](https://github.com/nivoset/wyatt/actions/runs/47533276272)
- [Push run and artifacts](https://github.com/nivoset/wyatt/actions/runs/47533270716)
