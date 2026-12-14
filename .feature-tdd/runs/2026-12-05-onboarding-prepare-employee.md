# Prepare onboarding for an employee

The scenario originally failed with `Needs implementation`. An authorized administrator records a start date, employment approval reference, and ordered required onboarding actions. The linked employee can read the first required action and its instructions.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Prepare onboarding for an employee' --repeat-each=2 --retries=0
pnpm --filter @wyatt/onboarding typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/onboarding test
```

Both focused runs passed. Two consecutive service runs each passed all 216 implemented scenarios with retries disabled. Both type checks and all 33 onboarding package tests passed. Generation counted 119 of 335 scenarios with placeholder steps, down from 120.

## Scoped Vette review

Approved for service-level onboarding preparation and employee retrieval in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The designated preparation permission protects plan creation. The approved employment details are supplied by the authorized administrator, with an approval reference retained as evidence. Acceptance denies an employee write and a missing approval reference.
- The unique organization and employee key preserves the original plan. Acceptance tries a different second write and verifies the original action remains visible.
- The read derives the employee from the signed-in account and respects the organization and preparation time. Acceptance denies unrelated and cross-organization reads and retrieves only the first required action.
