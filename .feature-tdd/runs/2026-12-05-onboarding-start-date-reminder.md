# Configure a start-date onboarding reminder

The scenario originally failed with `Needs implementation`. An authorized administrator saves and reads a draft reminder. The draft specifies an employee start-date trigger, a signed calendar-day offset, a message, and the intended group of employees with prepared onboarding.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Configure a start-date onboarding reminder' --repeat-each=2 --retries=0
pnpm --filter @wyatt/onboarding typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/onboarding test
```

Both focused runs passed. Two consecutive service runs each passed all 225 implemented scenarios with retries disabled. Both type checks and all 33 onboarding package tests passed. Generation counted 110 of 335 scenarios with placeholder steps, down from 111.

## Scoped Vette review

Approved for pre-enablement configuration and review in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The same designated permission gates draft creation and review. Organization-scoped storage and read filters protect the configuration. Acceptance denies employee creation and reads and a cross-organization lookup.
- Input validation requires a whole calendar-day offset within one year and a nonempty message. The acceptance scenario rejects a fractional offset and verifies the saved trigger, offset, message, and worker group.
- The draft is stored as configuration. Acceptance verifies draft status and an empty recipient reminder list after creation.
