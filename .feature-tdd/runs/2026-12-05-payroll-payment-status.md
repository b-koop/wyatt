# Track a payroll payment that has not completed

The scenario originally failed with `Needs implementation`. An authorized administrator can read a pending status for approved payroll while waiting for confirmation. A separately authorized recorder can record a source reference for an unresolved outcome or completion. Completion takes precedence once recorded. The workflow tracks observations from the payment process.

```sh
DATABASE_URL="$DATABASE_OWNER_URL" pnpm --filter @wyatt/finance migrate
pnpm --filter @wyatt/finance typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/finance test
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Track a payroll payment that has not completed' --repeat-each=2 --retries=0
```

Both focused runs passed. Two consecutive service runs each passed all 253 implemented scenarios with retries disabled. Both type checks and all 31 finance package tests passed. Generation counted 82 of 335 scenarios with placeholder steps, down from 83.

## Scoped Vette review

Approved for tenant-scoped payroll payment status tracking in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Approved payroll is required for both recording and reading payment observations. Separate permissions control the read and write. The test denies cross-organization access and an observation recorded before approval.
- Observations are append-only. An identical retry succeeds and preserves the stored confirmation, while a conflicting source reference for the same outcome is rejected.
- Acceptance independently verifies pending, unresolved, and completed statuses and confirms that payment status tracking preserves the approval record.
