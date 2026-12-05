# Report an apparent wage statement error

The scenario originally failed with `Needs implementation`. The employee can report a possible error against their furnished 2025 Form W-2. An authorized filer can review the report and connect a required correction to the existing Form W-2c workflow for that statement. That workflow handles subsequent approval and external filing evidence. [2025 General Instructions for Forms W-2 and W-3](https://www.irs.gov/pub/irs-prior/iw2w3--2025.pdf)

```sh
DATABASE_URL="$DATABASE_OWNER_URL" pnpm --filter @wyatt/finance migrate
pnpm --filter @wyatt/finance typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/finance test
pnpm exec bddgen test
pnpm exec playwright test --project=service 'pay-and-benefits/employee.feature.spec.js' --grep 'Report an apparent wage statement error' --repeat-each=2 --retries=0
```

Both focused runs passed. Two consecutive service runs each passed all 262 implemented scenarios with retries disabled. Both type checks and all 31 finance package tests passed. Generation counted 73 of 335 scenarios with placeholder steps, down from 74.

## Scoped Vette review

Approved for the report, filer review, and correction linkage in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The report requires a furnished statement for the employee principal and organization. The employee can read their own report, and the filer queue requires wage correction permission.
- A correction-required decision must reference an existing correction for the same underlying statement and organization. Concurrent or conflicting decisions cannot replace an existing verdict.
- The acceptance test verifies that the filer sees the pending report, the employee sees the resulting decision, and the correction retains its separate approval and filing states.
