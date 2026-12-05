# Respond when a person leaves a shared-account group

The scenario initially failed with `Needs implementation`. A group administrator can remove a departing member, and the service rotates its shared authenticator when the configured procedure requires rotation. The local verifier requires current membership and the valid authenticator.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Respond when a person leaves a shared-account group' --repeat-each=2 --retries=0
pnpm --filter @wyatt/access typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/access test
```

Both focused runs passed. Two consecutive runs each passed all 200 implemented service scenarios with retries disabled. Both type checks and the access integration test passed. Generation found 135 scenarios with placeholder steps out of 335 total, down from 136.

## Scoped Vette review

Approved for local shared-group revocation and authenticator rotation in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Membership removal and conditional rotation use one transaction and lock the group row. Repeating a successful removal leaves the current credential in place. Acceptance exercises both rotation policies and rejects a caller without group management permission.
- The service generates high-entropy authenticators and stores a digest. The verifier requires current membership, tenant scope, and an active worker account. Acceptance rejects both credentials for the departed worker, rejects the old credential after rotation, and accepts the replacement for a remaining member.
- Verification covers the local service. The replacement authenticator is available to the administrator in the successful rotation response for distribution.
