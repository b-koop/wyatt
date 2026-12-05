# Refuse an unauthorized onboarding change

The scenario originally failed with `Needs implementation`. The employee's approved onboarding date remains in effect when an administrator without approval authority attempts to change it. The administrator can look up the configured review owner with route-read permission.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Refuse an unauthorized onboarding change' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workflow typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workflow test
```

Both focused runs passed. Two consecutive service runs each passed all 220 implemented scenarios with retries disabled. Both type checks and all 11 workflow package tests passed. Generation counted 115 of 335 scenarios with placeholder steps, down from 116.

## Scoped Vette review

Approved for rejection of unauthorized onboarding date changes and discovery of the configured review route in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Existing onboarding permissions distinguish approval from recording. Acceptance denies approval by a recorder and rejects recording a nonexistent approval. The employee still sees the original date.
- Route lookup requires the dedicated read permission and uses the configured business area and organization. Acceptance verifies the configured owner, a permission denial, and cross-organization isolation.
- The lookup reads route configuration and returns the business area and review owner.
