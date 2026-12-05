# Narrow an onboarding trigger to relevant changes

The scenario originally failed with `Needs implementation`. An authorized administrator records a condition for a supported worker field and evaluates candidate updates. The condition matches when the field is the configured one and its previous and current values differ.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Narrow an onboarding trigger to relevant changes' --repeat-each=2 --retries=0
pnpm --filter @wyatt/onboarding typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/onboarding test
```

Both focused runs passed. Two consecutive service runs each passed all 226 implemented scenarios with retries disabled. Both type checks and all 33 onboarding package tests passed. Generation counted 109 of 335 scenarios with placeholder steps, down from 110.

## Scoped Vette review

Approved for configuration and service-level evaluation of candidate updates in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The configurable worker fields are start date, role, and work location. The matcher compares the configured field and both supplied values. Acceptance verifies a changed start date matches and an unchanged date and work-location update do not match.
- Configuration and evaluation require the designated permission. Acceptance checks that an employee cannot use either operation and that a different organization cannot evaluate the condition.
- The evaluation returns the configured field and match result. Candidate values are used only for the comparison.
