# Refer a mismatched supplier invoice for review

The scenario started with a placeholder failure. The procurement service now compares a supplier invoice with its order and receipt, saves the review inputs, and returns the discrepancies after reading the saved review.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Refer a mismatched supplier invoice for review' --repeat-each=2 --retries=0
```

Both targeted runs passed. The generated service suite contains 82 implemented scenarios and 253 with placeholder steps.
All 82 implemented service scenarios passed twice with retries disabled. Procurement and service type checks and all 11 procurement package tests passed.

## Scoped Vette review

Approved for review of a supplied order, receipt, and invoice snapshot with one line and one currency. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The service compares whole quantities and integer prices in minor units against each source. The feature specifies a receipt for eight units and an invoice for ten. The fixture supplies an order for ten units at the receipt's unit price, which exercises an order price discrepancy and both receipt discrepancies.
- Writing and reading the review require procurement review authority. The scenario checks that a caller without that authority cannot write a review. The query and row-level security restrict saved snapshots to the request's organization.
- An immutable snapshot retains the supplied evidence and review time. The scenario verifies that a fresh read returns the same discrepancies. A match or mismatch carries no payment approval.
- The reviewer supplies the source values. Order and receipt ingestion, multi-line matching, and payment authorization require separate coverage.
