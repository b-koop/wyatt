# Record damaged goods separately from accepted stock

The scenario initially failed at a placeholder. It now records one delivery with ten accepted units and two disputed units. The saved receipt exposes both quantities and the stock balance increases by ten.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Record damaged goods separately from accepted stock' --repeat-each=2 --retries=0
```

The generated service suite contains 85 implemented scenarios and 250 with placeholder steps.
Both targeted runs and both 85-case service runs passed with retries disabled. Procurement and service type checks and all 11 procurement package tests passed.

## Scoped Vette review

Approved for recording disputed units on a single-line goods receipt and excluding them from accepted stock. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The existing tenant-scoped, append-only receipt stores both counts in one write. Validation rejects negative or fractional counts and requires a positive, safely represented total. The scenario checks a negative dispute count and duplicate delivery submission.
- The order guard checks the full new delivery quantity. Accepted stock and fulfillment count only accepted units, so the dispute leaves two units outstanding for follow-up.
- Migration gives all older receipts zero disputed units. The receiving API keeps the earlier response shape for zero-dispute receipts. The complete and partial delivery scenarios exercise that path.
- The damaged delivery fixture links the goods to a registered order for twelve units. Resolving disputes and changing the condition of previously accepted inventory require separate coverage.
