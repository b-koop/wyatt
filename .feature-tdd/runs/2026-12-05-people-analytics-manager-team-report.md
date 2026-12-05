# Use an authorized report for team planning

The scenario originally failed with `Needs implementation`. A manager with team planning report permission can view an aggregate snapshot for their recorded direct reports. The result identifies its purpose, metric definition, snapshot time, and data limitations.

```sh
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Use an authorized report for team planning' --repeat-each=2 --retries=0
```

Both focused runs passed. Two consecutive service runs each passed all 270 implemented scenarios with retries disabled. Both type checks and all 42 workforce package tests passed. Generation counted 65 of 335 scenarios with placeholder steps, down from 66.

## Scoped Vette review

Approved for manager-scoped team planning snapshots in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The service requires dedicated permission and counts profiles assigned to the authenticated manager in the active organization. It considers recorded assignments effective on the snapshot date.
- The test creates five direct reports and a profile assigned elsewhere. It checks that only the aggregate count and the approved report metadata are returned.
- The query returns a count without retrieving worker details. Results below the existing minimum group size are suppressed.
