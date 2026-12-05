# Confirm an order with its delivery date

The scenario initially failed at a placeholder. A buyer now assigns an existing receiving order to a supplier principal. The assigned principal reads the order and confirms a date, which the buyer can retrieve.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Confirm an order with its delivery date' --repeat-each=2 --retries=0
```

The generated service suite contains 92 implemented scenarios and 243 with placeholder steps.
Both targeted runs and both 92-case service runs passed with retries disabled. Procurement and service type checks and all 11 procurement package tests passed.

## Scoped Vette review

Approved for service-level order assignment and supplier confirmation. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Buyer assignment and reading use distinct permissions. Supplier reading and confirmation also check the stored principal assignment. The scenario verifies that a different supplier principal cannot read or confirm the order even with the corresponding permission.
- The service rejects a date before the confirmation day in UTC. The database records the confirmed delivery date and time together. A guarded update preserves the first confirmation, and the scenario checks that a second confirmation with a different date fails.
- Organization-scoped row-level security and the order foreign key keep assignments attached to existing orders in the same organization. The buyer supplies the supplier's principal assignment. Supplier directory validation and external delivery of order notifications require separate coverage.
