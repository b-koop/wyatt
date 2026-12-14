# Correct a submitted time record

The scenario initially failed at a `Needs implementation` step. The timekeeping service now records contractor time against a registered agreement period and routes correction requests to the reviewer assigned to that engagement. The contractor can read the decision and reason for their own request.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Correct a submitted time record' --repeat-each=2 --retries=0
pnpm --filter @wyatt/timekeeping typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/timekeeping test
```

Both targeted runs passed. Two consecutive runs of the implemented service suite each passed all 122 scenarios. All four runs used retries disabled. Both type checks and all 44 timekeeping tests passed, including PostgreSQL tests. Generation found 122 implemented service scenarios and 213 scenarios with placeholder steps.

## Scoped Vette review

Approved for routing and recording an initial correction decision for contractor time. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The registered engagement binds the contractor, reviewer, organization, and agreed period. A second participant with review permission cannot decide in place of the assigned reviewer. The scenario verifies denial of an out-of-period request and an unrelated status read.
- Records, correction proposals, and decisions use distinct insert-only evidence. A decision's key prevents overwrite. The scenario covers both an incorrect submitted record with an accepted correction and a missing work date requiring more information.
- This workflow records a decision and reason. Applying payment changes or resubmitting information after a decision requires separate behavior and policy.
