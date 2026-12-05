# Approve a reviewed contractor invoice

The Pay and Benefits scenario originally failed with `Needs implementation`. It now exercises the existing contractor invoice review and approval operations. The payer reviews a submitted invoice with matching commercial terms and records an approval separately from payment. A later payment rejection appears as its own outcome.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service 'pay-and-benefits/contractor.feature.spec.js' --grep 'Approve a reviewed contractor invoice' --repeat-each=2 --retries=0
```

Both focused runs passed. Two consecutive service runs each passed all 257 implemented scenarios with retries disabled. Generation counted 78 of 335 scenarios with placeholder steps, down from 79.

## Scoped Vette review

Approved for payer approval and the payment boundary in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The payer views the submitted claim and agreed terms before approving. The acceptance test denies approval without review permission and rejects self-approval even with that permission.
- The payer read after approval contains the approved invoice. The payment recorder is separately authorized, and recording a later payment rejection adds its own result while retaining the approval.
