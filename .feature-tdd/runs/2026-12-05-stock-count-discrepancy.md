# Report a stock count discrepancy

The scenario started with a placeholder failure. It now submits a count of 41 against a recorded balance of 45 and reads a four-unit discrepancy pending investigation. The recorded balance stays at 45.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Report a stock count discrepancy' --repeat-each=2 --retries=0
```

The generated service suite contains 86 implemented scenarios and 249 with placeholder steps.
Both targeted runs and both 86-case service runs passed with retries disabled. Procurement and service type checks and all 11 procurement package tests passed.

## Scoped Vette review

Approved for recording and reading a stock count discrepancy based on accepted receipts for an item. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The receiving view and discrepancy insertion use the same balance calculation. The insert captures the balance in one database statement and leaves stock untouched. The response reports recorded minus counted as a decimal string without assigning a cause.
- Reporting and reading use separate permissions and tenant-scoped row-level security. The scenario checks that a caller with order registration authority cannot report a discrepancy.
- An insert-only record preserves the submitted count and its recorded balance. The scenario checks that a matching count does not produce a discrepancy and that repeating a reference with a changed count cannot overwrite the original.
- The reference order identifies the item being counted. Broader inventory sources, investigation outcomes, and approved stock adjustments require separate coverage.
