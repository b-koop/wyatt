# Record a complete delivery

The scenario initially failed at a placeholder. It now registers the purchase order for receiving, records an accepted delivery, and reads the linked receipt, outstanding order quantity, and received stock for the item.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Record a complete delivery' --repeat-each=2 --retries=0
```

The generated service suite contains 83 implemented scenarios and 252 with placeholder steps.
Both targeted runs and both consecutive 83-case service runs passed with retries disabled. Procurement and service type checks and all 11 procurement package tests passed.

## Scoped Vette review

Approved for receiving an accepted single-line delivery and tracking the received stock through the service. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Order registration, receipt recording, and reading use distinct permissions. The scenario checks that order registration authority alone cannot receive goods. Organization-scoped row-level security and a foreign key keep the receipt tied to its registered order.
- The transaction serializes competing receipts before reading the outstanding balance. A unique receipt reference and append-only storage protect the stock quantity on repeat submissions. The scenario races two different references against the same order, retries the winner, and verifies that only one receipt increased stock.
- Received stock is the sum of accepted receipts for the item in the organization, returned as a decimal string to preserve precision. Opening balances, stock removals, and allocation to individual warehouses require separate coverage.
