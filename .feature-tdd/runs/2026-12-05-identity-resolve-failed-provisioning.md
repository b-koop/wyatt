# Resolve failed provisioning

The scenario initially failed with `Needs implementation`. An administrator can take ownership of an approved request that failed provisioning. The requester sees the responsible owner and current status. The request remains unresolved until provisioning succeeds or the responsible owner records a denial.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Resolve failed provisioning' --repeat-each=2 --retries=0
pnpm --filter @wyatt/access typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/access test
```

Both focused runs passed. Two consecutive runs each passed all 196 implemented service scenarios with retries disabled. Both type checks and the access integration test passed. Generation found 139 scenarios with placeholder steps out of 335 total, down from 140.

## Scoped Vette review

Approved for service-level recovery from a provisioning attempt before the authorized start in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Recovery review requires provisioning permission and an unresolved recorded failure. The guarded update records the responsible administrator. Acceptance rejects an unauthorized reviewer and a denial by another administrator.
- A later retry can provision the approved entitlement after the authorized start. Denial requires a reason and prevents a subsequent grant. The database constraint also excludes simultaneous denial and provisioning.
- Acceptance verifies requester visibility of the failure, owner, confirmed provisioning, and denial. The joiner sees only the successfully provisioned entitlement in the local access registry.
