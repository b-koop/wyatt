# Update onboarding after an approved start-date change

The scenario originally failed with `Needs implementation`. An authorized approver confirms a revised date and an administrator records that approval. The employee's onboarding view then shows the revised date, and the administrator receives the names of onboarding actions that need review. Actions default to date-dependent unless explicitly marked independent.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Update onboarding after an approved start-date change' --repeat-each=2 --retries=0
pnpm --filter @wyatt/onboarding typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/onboarding test
```

Both focused runs passed. Two consecutive service runs each passed all 217 implemented scenarios with retries disabled. Both type checks and all 33 onboarding package tests passed. Generation counted 118 of 335 scenarios with placeholder steps, down from 119.

## Scoped Vette review

Approved for employee onboarding date approval, recording, and action review in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Separate permissions govern approval and recording, and both use organization scope. Acceptance denies employee writes and cross-organization recording. Approval alone leaves the employee's view on the original date.
- A transaction lock serializes recordings for an employee plan. Each approval captures the revision it was based on. Acceptance rejects a competing approval against the old revision and confirms a repeat recording returns the same result.
- Employee reads use the latest change recorded as of the read time. The test checks old and revised views and confirms the review list contains the date-dependent action and excludes the independent one.
