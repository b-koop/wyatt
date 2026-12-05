# Review payroll inputs before calculation

The scenario originally failed with `Needs implementation`. An authorized payroll reviewer compares the supplied prepared input snapshot against the supplied approved compensation snapshot for the period. The result identifies missing inputs, missing approved compensation, and inconsistencies in rate, currency, or change reference. Readiness applies to the supplied snapshots.

```sh
pnpm --filter @wyatt/finance typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/finance test
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Review payroll inputs before calculation' --repeat-each=2 --retries=0
```

Both focused runs passed. Two consecutive service runs each passed all 251 implemented scenarios with retries disabled. Both type checks and all 31 finance package tests passed. Generation counted 84 of 335 scenarios with placeholder steps, down from 85.

## Scoped Vette review

Approved for pay input reconciliation of supplied snapshots in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Review requires the payroll input review permission. Dates, currency format and integer minor-unit rates are validated. Duplicate employee entries are rejected before comparison.
- The comparison reports employee references and field names for resolution. The test covers discrepancies in both directions, mismatched rate and change reference, and a clean comparison.
- The operation returns a review result before calculation. Compensation snapshots are supplied by the caller, so this result records consistency between those inputs.
