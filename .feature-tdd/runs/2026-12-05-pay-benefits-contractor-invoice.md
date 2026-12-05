# Submit an invoice for contracted work

The Pay and Benefits scenario originally failed with `Needs implementation`. It now uses the existing contractor submission service and a payer review operation that retrieves the claimed amount and the recorded commercial terms as of invoice submission.

```sh
pnpm --filter @wyatt/finance typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/finance test
pnpm exec bddgen test
pnpm exec playwright test --project=service 'pay-and-benefits/contractor.feature.spec.js' --grep 'Submit an invoice for contracted work' --repeat-each=2 --retries=0
```

Both focused runs passed. Two consecutive service runs each passed all 256 implemented scenarios with retries disabled. Both type checks and all 31 finance package tests passed. Generation counted 79 of 335 scenarios with placeholder steps, down from 80.

## Scoped Vette review

Approved for the contractor submission and payer review boundary in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The existing contractor submission flow receives a claimed amount and agreement reference. The payer read requires invoice review permission and is limited to the active organization and a different principal from the submitter.
- Terms match the invoice organization, contractor, and agreement. The test records a later rate and verifies that it does not replace the terms shown for the submitted invoice.
- The read returns the distinct claimed amount and rate so the payer can review the discrepancy against the payment basis.
