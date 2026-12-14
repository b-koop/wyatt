# Correct an inaccurate workforce measure

The scenario originally failed with `Needs implementation`. An authorized analyst can generate a current snapshot of employee profile counts by occupation. After the record owner approves an occupation correction through the existing workflow, refreshing the report aggregates the corrected profiles and labels the snapshot time and data source.

```sh
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Correct an inaccurate workforce measure' --repeat-each=2 --retries=0
```

Both focused runs passed. Two consecutive service runs each passed all 265 implemented scenarios with retries disabled. Both type checks and all 42 workforce package tests passed. Generation counted 70 of 335 scenarios with placeholder steps, down from 71.

## Scoped Vette review

Approved for refreshing an internal occupation snapshot in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The report requires staffing report permission and retrieves only aggregate counts scoped to the active organization.
- The test verifies the initial bucket, the authorized source correction, and the refreshed bucket with the prior occupation excluded.
- The returned metadata identifies a current snapshot of employee profiles and includes the snapshot timestamp.
