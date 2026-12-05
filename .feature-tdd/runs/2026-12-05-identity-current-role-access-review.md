# Review access that conflicts with a worker's current role

The scenario initially failed with `Needs implementation`. An administrator can record a decision that revokes obsolete local entitlements identified by an approved access review. Existing authorized access is retained, and provisioning any newly required entitlement still requires its own approval.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep "Review access that conflicts with a worker's current role" --repeat-each=2 --retries=0
pnpm --filter @wyatt/access typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/access test
```

Both focused runs passed. Two consecutive runs each passed all 199 implemented service scenarios with retries disabled. Both type checks and the access integration test passed. Generation found 136 scenarios with placeholder steps out of 335 total, down from 137.

## Scoped Vette review

Approved for local entitlement remediation in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Decision recording requires a dedicated permission and a completed, organization-scoped reconciliation. The store rejects a first decision when a newer approved change is visible. Grant timestamps bound remediation to the reviewed snapshot.
- Revocations and decision recording commit together. A unique revocation key and the reviewed row lock make retries repeat the recorded outcome. Acceptance denies a different organization and verifies that a revoked request cannot be provisioned again.
- The access service retains the authorized entitlement and requires an independent approval before provisioning the new entitlement. Acceptance verifies both checks against the local entitlement registry.
