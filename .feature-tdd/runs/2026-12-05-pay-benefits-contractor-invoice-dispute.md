# Resolve a disputed contractor invoice

The Pay and Benefits scenario originally failed with `Needs implementation`. It now exercises the existing invoice workflow from payer review of a discrepancy through a request for clarification, contractor correction, and payer approval.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service 'pay-and-benefits/contractor.feature.spec.js' --grep 'Resolve a disputed contractor invoice' --repeat-each=2 --retries=0
```

Both focused runs passed. Two consecutive service runs each passed all 258 implemented scenarios with retries disabled. Generation counted 77 of 335 scenarios with placeholder steps, down from 78.

## Scoped Vette review

Approved for the contractor invoice dispute and resolution path in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The payer sees the difference between the claimed amount and the agreed fixed price before returning the invoice with a reason.
- The contractor reads the return reason and distinct disputed status. Approval conflicts until there is a correction. A cross-organization correction attempt also conflicts.
- The corrected invoice returns to payer review. Approval preserves the corrected amount and the earlier dispute reason in the contractor's independent read.
