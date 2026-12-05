# Communicate a grievance outcome without exposing another person's private sanction

The scenario initially failed with `Needs implementation`. The designated handler records the grievance outcome before publishing it. The reporting employee can read the published decision and any applicable appeal instructions.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep "Communicate a grievance outcome without exposing another person's private sanction" --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 184 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 151 scenarios with placeholder steps out of 335 total, down from 152.

## Scoped Vette review

Approved for recording and publishing a service-level grievance outcome in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Recording and publishing require outcome-management permission and the designated grievance handler. The separate publish command retains the first publication time. Acceptance checks that another account with the permission cannot publish this grievance.
- The employee query selects the decision, appeal instructions, and publication time for the reporting account. Acceptance confirms the outcome is inaccessible before publication and verifies the exact fields received after publication.
- An authorized handler needs a separate permission to see the recorded sanction. The acceptance scenario confirms the sanction is stored, omitted from ordinary handler views, and absent from employee results. The handler supplies employee-facing appeal instructions.
