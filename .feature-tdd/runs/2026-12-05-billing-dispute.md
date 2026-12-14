# Raise a billing dispute

The focused acceptance test failed before implementation because the issued-invoice operation was unregistered. Billing staff can now record an issued customer invoice against a completed delivery handed off to billing. The invoice customer can submit a reason and receive a dispute reference and confirmed amount in the invoice currency. When the customer omits the amount, the dispute uses the full invoice amount. Billing reviewers can retrieve the dispute, invoice amount, accepted order terms, and completion evidence reference.

```sh
pnpm --filter @wyatt/finance typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/finance test
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Raise a billing dispute' --repeat-each=2 --retries=0
node scripts/run-service-e2e.mjs
```

Both package type checks and all 31 finance package tests passed. The focused scenario passed twice with retries disabled. Two consecutive service regression runs passed all 281 runnable tests each. The generated service suite still includes 54 scenarios with placeholder steps and 13 drafts with missing steps.

## Scoped Vette review

Approved in self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2` for the service workflow, authorization, data integrity, amounts, and retries.

- The invoice owner is checked against the service principal before submission and again when writing the dispute. Billing review requires its own permission. The acceptance test exercises same-organization customer isolation, role separation, and cross-organization read denial.
- Both tables enforce organization row-level security and composite foreign keys. The issued invoice references a recorded handoff, which in turn references its delivery evidence. The database grants the application read and insert access.
- The receipt uses integer minor units and the issued invoice currency. The acceptance test checks both full and partial disputes and rejects amounts above the invoice total.
- Identical retries return the original result and preserve the original submission timestamp. Conflicting invoice data and changed dispute reasons are rejected.
