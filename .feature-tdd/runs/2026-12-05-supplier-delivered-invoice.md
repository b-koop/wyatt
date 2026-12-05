# Submit an invoice for delivered goods

The scenario initially failed at a placeholder. It now records a receipt for eight of twelve ordered units. The assigned supplier submits an invoice for eight units, and the buyer can read it next to the order and accepted receipt quantities.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Submit an invoice for delivered goods' --repeat-each=2 --retries=0
```

The generated service suite contains 94 implemented scenarios and 241 with placeholder steps. All 20 procurement-and-supply-chain scenarios now have implemented steps.
Both targeted runs and both 94-case service runs passed with retries disabled. Procurement and service type checks and all 11 procurement package tests passed.

## Scoped Vette review

Approved for invoice submission against a specific accepted receipt and retrieval for buyer review. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The service verifies that the receipt belongs to the specified order and the submitting supplier is assigned to the order. Separate buyer-review permission controls invoice retrieval. The scenario checks both submission and review denials.
- Receipt-scoped transaction locking protects accepted quantity from concurrent invoice submissions. The scenario rejects an invoice for more than the accepted quantity and races two submissions for the same eight units. Only one is saved.
- A scoped unique invoice reference prevents replay, and the receipt foreign key preserves the review context. The service records a pending review state. Price reconciliation, payment authorization, and settlement require separate coverage.
