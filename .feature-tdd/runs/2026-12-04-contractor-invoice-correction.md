# Respond to an invoice returned for correction

The first run of the contractor scenario failed at the placeholder. The implemented scenario submits an invoice, records an authorized return with a reason, resubmits corrected work details and amount, and reads the corrected status alongside the prior decision.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Respond to an invoice returned for correction' --repeat-each=2 --retries=0
```

The generated service suite contains 335 scenarios. The implemented set grew from 73 to 74, leaving 261 scenarios with placeholder steps.
All 74 implemented cases passed on consecutive runs with retries disabled, in 20.9 s and 14.3 s. Finance and service type checks passed, along with all 31 finance package tests.

## Scoped Vette review

Approved for the first return and contractor resubmission at the service boundary. Reviewed the implementation against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- An authorized reviewer records the reason. The scenario checks an unauthorized reviewer, a blank reason, and an attempt to overwrite the decision.
- Corrections require a prior return and the contractor's ownership. The scenario checks premature submission, another contractor's submission and read, and repeat submission.
- PostgreSQL stores the original, return decision, and correction separately. Organization-scoped foreign keys and row-level security keep the records in one tenant. Unique keys and insert-only grants preserve the decision and correction when requests repeat or race.
- A single return and resubmission satisfies this scenario. Additional review cycles and payment processing need their own implementation and verification.
