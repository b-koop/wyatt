# Provision approved access for a joiner

The scenario initially failed with `Needs implementation`. An authorized administrator can provision an approved entitlement after the joiner's authorized start. The requester can read the provisioning status, and the joiner sees the provisioned entitlement in the access service.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Provision approved access for a joiner' --repeat-each=2 --retries=0
pnpm --filter @wyatt/access typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/access test
```

Both focused runs passed. Two consecutive runs each passed all 195 implemented service scenarios with retries disabled. Both type checks and the access integration test passed. Generation found 140 scenarios with placeholder steps out of 335 total, down from 141.

## Scoped Vette review

Approved for service-level joiner entitlement provisioning in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Start authorization, request, approval, and provisioning have separate permissions. The request needs a recorded start, and the joiner and requester cannot approve the request. The acceptance scenario rejects an unapproved entitlement and an unauthorized provisioner.
- Provisioning derives the entitlement from the approved record and keeps the first successful timestamp and administrator. Retries leave the entitlement view unduplicated. Organization isolation and actor checks restrict the joiner's entitlement view and requester receipt.
- Verification covers the local access service entitlement registry. An integration with an external identity provider is outside this acceptance boundary.
