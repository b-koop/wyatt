# Reconcile a payment with accounting records

The scenario initially failed at a placeholder. It now records the payment and accounting sources for a period through the finance service, reconciles them, and reads the results for follow-up.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Reconcile a payment with accounting records' --repeat-each=2 --retries=0
```

Both targeted runs passed. The 335 generated service scenarios include 78 implemented scenarios and 257 with placeholder steps. Finance and service type checks and all 31 finance package tests passed.
All 78 implemented cases passed on consecutive service runs with retries disabled.

## Scoped Vette review

Approved for service-level, one-to-one reconciliation of a supplied reporting-period snapshot. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Matching uses the exact reference, currency, and integer amount in minor units. The scenario checks a match across posting dates, unmatched items on both sides, and an amount mismatch under a shared reference. Duplicate references within a source are rejected as ambiguous.
- Separate permissions govern recording sources, reconciling, and reading results. The scenario checks that results are unavailable before reconciliation and that recording-source permission alone cannot reconcile.
- Row-level security scopes each snapshot to its organization. Source fields are insert-only for the app role. A guarded update records the first reconciliation actor and time. Repeat reconciliation of the same snapshot returns a conflict.
- Results are derived from the immutable snapshot using the current matching rule. Bank and ledger integrations, split matches, and versioned reconciliation policies require separate coverage.
