# Review succession coverage

The scenario first failed with `Needs implementation`. An authorized administrator can review identified critical roles with distinct lists of readiness assessment references and confirmed appointment references. A role with neither kind of evidence remains visible. Recording a confirmed appointment reference requires dedicated permission.

```sh
pnpm --filter @wyatt/talent typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/talent test
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Review succession coverage' --repeat-each=2 --retries=0
```

Both type checks, all 40 talent package tests, and both focused runs passed. Two consecutive service regression runs each passed all 277 runnable scenarios with retries disabled. BDD generation counted 58 placeholder-backed cases and 13 draft cases with missing steps in the 348 generated service scenarios.

## Scoped Vette review

Approved in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`. Scope covered tenant isolation, authority, time boundaries, and classification of recorded evidence.

- A planner with permission to record readiness evidence cannot record confirmed appointments using that permission. The viewer requires dedicated succession coverage read permission.
- Coverage uses recorded references. The operation records evidence of appointments already confirmed elsewhere. The review includes roles with no evidence and keeps each reference in its declared category.
- The database scopes both critical roles and evidence to the organization. The acceptance test also verifies that the same read permission in another organization cannot see those roles.
