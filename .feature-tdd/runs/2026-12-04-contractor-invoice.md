# Submit an invoice for contracted work

The contractor scenario in `e2e/features/finance-and-spend/contractor.feature` started with a `Needs implementation` failure. The first implemented run exposed a PostgreSQL timestamp mapping issue. After normalizing receipt timestamps at the repository boundary, the contractor could read exactly the invoice recorded on submission.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service e2e/features/finance-and-spend/contractor.feature --grep 'Submit an invoice for contracted work' --repeat-each=2 --retries=0
```

The 335 generated service cases now include 262 cases referencing placeholders, down from 263. Finance and service type checks and all 31 finance package tests passed.
All 73 implemented cases passed twice with retries disabled, in 18.9 s and 14.3 s.

## Scoped Vette review

Approved for invoice intake and receipt. The submission stores the identifying references, work description, integer amount in minor units, currency, and receipt time. PostgreSQL prevents duplicate invoice references per organization and contractor. The contractor reads back only invoices they own, and the scenario checks duplicate submission and another worker's denied read. The agreement reference is supplied by the contractor. Whether the agreement covers the work remains part of the subsequent review.
