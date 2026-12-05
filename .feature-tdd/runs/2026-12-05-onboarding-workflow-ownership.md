# Recover when workflow ownership or access changes

The scenario originally failed with `Needs implementation`. An authorized administrator can record a loss of access by suspending the affected onboarding trigger condition. A reviewer can inspect the suspension and restore oversight by taking ownership when they also have configuration permission.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Recover when workflow ownership or access changes' --repeat-each=2 --retries=0
pnpm --filter @wyatt/onboarding typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/onboarding test
```

Both focused runs passed. Two consecutive service runs each passed all 227 implemented scenarios with retries disabled. Both type checks and all 33 onboarding package tests passed. Generation counted 108 of 335 scenarios with placeholder steps, down from 109.

## Scoped Vette review

Approved for administrator-recorded suspension and takeover of onboarding trigger oversight in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Suspension and review require the oversight permission. Restoration also checks the new owner's current configuration permission. Acceptance denies the former owner's unauthorized action and a recovery attempt without configuration permission.
- Organization scope protects the condition and oversight record. Evaluation requires active oversight and the current owner's identity. Acceptance checks suspended evaluation, cross-organization lookup, and evaluation after transfer by both principals.
- Updates atomically verify the prior status, and suspension also verifies the expected owner. Acceptance confirms a stale notice about the former owner cannot suspend the recovered workflow.
