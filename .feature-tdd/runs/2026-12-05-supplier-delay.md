# Notify the buyer of a late delivery

The scenario initially failed at a placeholder. The assigned supplier now records an expected delay with a revised date, and the buyer can read it against the purchase order alongside the original confirmation.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Notify the buyer of a late delivery' --repeat-each=2 --retries=0
```

The generated service suite contains 93 implemented scenarios and 242 with placeholder steps.
Both targeted runs and both 93-case service runs passed with retries disabled. Procurement and service type checks and all 11 procurement package tests passed.

## Scoped Vette review

Approved for recording and exposing supplier delay notices at the service boundary. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Reporting requires a delay permission and the supplier assignment on the order. The scenario rejects a report from an unassigned principal and a report before order confirmation.
- The revised date must be after the original commitment and cannot precede the report day in UTC. The scenario rejects a date equal to the original commitment.
- An organization-scoped foreign key attaches each notice to the assigned order. The original confirmation is retained and a unique key prevents recording the same revised date twice. A fresh buyer read verifies the original date and a single notice.
- The buyer receives the notice through the order read service. External notification delivery and buyer acknowledgement require separate coverage.
