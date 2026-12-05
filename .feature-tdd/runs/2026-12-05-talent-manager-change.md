# Adjust expectations after a manager change

The scenario first failed with `Needs implementation`. A manager can record feedback against a linked worker's performance objective. After a scheduled reporting change takes effect, the incoming manager can review the same objective and feedback with their original authors and dates.

```sh
pnpm --filter @wyatt/talent typecheck
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/talent test
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Adjust expectations after a manager change' --repeat-each=2 --retries=0
node scripts/run-service-e2e.mjs
```

The dependency boundary check passed. All three type checks, all 40 talent package tests, and both focused runs passed. Two consecutive service regression runs each passed all 278 runnable scenarios with retries disabled. BDD generation counted 57 placeholder-backed cases and 13 draft cases with missing steps among 348 generated service scenarios.

## Scoped Vette review

Approved in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`. Scope covered access at the reporting change boundary, evidence attribution, and module boundaries.

- The shared service composes Workforce's effective reporting relationship with Talent's objective and feedback operations. Both operation permission and the recorded relationship are required.
- The acceptance test denies the incoming manager before the effective date, the outgoing manager after the effective date, and a caller from another organization.
- Feedback author and timestamp come from the authenticated context. The source objective keeps its worker attribution, and the handoff returns the original feedback author and dates.
