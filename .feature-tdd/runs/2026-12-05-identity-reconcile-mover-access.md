# Reconcile access after a mover event

The scenario initially failed with `Needs implementation`. An administrator reconciles the entitlements in a recorded role or location change against the worker's existing access. The stored result distinguishes newly authorized entitlements, retained access, and access pending removal with a responsible administrator.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Reconcile access after a mover event' --repeat-each=2 --retries=0
pnpm --filter @wyatt/access typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/access test
```

Both focused runs passed. Two consecutive runs each passed all 197 implemented service scenarios with retries disabled. Both type checks and the access integration test passed. Generation found 138 scenarios with placeholder steps out of 335 total, down from 139.

## Scoped Vette review

Approved for reconciliation and tracking pending removals in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Recording the approved entitlements and reconciling the change require separate permissions. The approval snapshot and live entitlements are scoped to the organization. Acceptance denies an unauthorized review and cross-organization access.
- A row lock protects the first reconciliation and subsequent calls return its original snapshot and removal owner. Acceptance verifies all three entitlement categories and preserves the first owner's assignment on reread.
- Verification covers tracked removal through the local access service. The review records newly authorized additions and pending removals for follow-up.
