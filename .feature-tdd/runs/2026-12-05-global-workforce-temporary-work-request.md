# Request permission to work temporarily from another country

The scenario initially failed with `Needs implementation`. A linked worker with an existing arrangement can request temporary work abroad by supplying the destination, physical work location, dates, and work pattern. The request enters organizational and local review. Its worker-facing receipt explicitly says the request does not grant permission to work at that location.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Request permission to work temporarily from another country' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 192 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 143 scenarios with placeholder steps out of 335 total, down from 144.

## Scoped Vette review

Approved for service-level worker intake, reviewer routing, and status receipt in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- People Operations records the existing entity, engagement model, origin, and responsible account against a linked worker. Submission uses those stored facts. Acceptance verifies that caller-supplied employer and engagement fields cannot replace them.
- The same atomic proposal and local task write creates ten assigned reviews. The worker receipt requires the originating worker and organization and exposes the plans and status. Acceptance rejects another account and cross-organization access.
- The acceptance scenario exercises a linked employee. The service also recognizes existing contractor profile links. Review assignments require the same country and topic designations as People Operations proposals.
