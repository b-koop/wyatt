# Approve reviewed payroll results

The scenario originally failed with `Needs implementation`. An authorized payroll reviewer records the calculated result reference and a different authorized approver records the decision. The decision updates the review record. Payment execution has its own lifecycle.

```sh
DATABASE_URL="$DATABASE_OWNER_URL" pnpm --filter @wyatt/finance migrate
pnpm --filter @wyatt/finance typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/finance test
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Approve reviewed payroll results' --repeat-each=2 --retries=0
```

Both focused runs passed. Two consecutive service runs each passed all 252 implemented scenarios with retries disabled. Both type checks and all 31 finance package tests passed. Generation counted 83 of 335 scenarios with placeholder steps, down from 84.

## Scoped Vette review

Approved for recording review provenance and the separate approval decision in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The review and decision require distinct permissions and actors. A decision must match a recorded review in the active organization. Acceptance covers a missing review, missing permission, self-approval, and a cross-organization attempt.
- The result reference is immutable and decision writes use an atomic conditional update. Identical retries retain the decision timestamp. A different decision cannot replace it.
- The read verifies review provenance and the approver's outcome. The operation writes the decision fields in the review record and does not initiate a payment.
