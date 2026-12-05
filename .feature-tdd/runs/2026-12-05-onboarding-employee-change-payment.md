# Change payment information

The employee onboarding scenario originally failed with `Needs implementation`. The linked employee can submit a new reference after an initial payroll information submission and retrieve the change receipt. The receipt records when Wyatt received the change. Payroll effective dates are determined by the payroll process.

```sh
DATABASE_URL="$DATABASE_OWNER_URL" pnpm --filter @wyatt/onboarding migrate
pnpm --filter @wyatt/onboarding typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/onboarding test
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Change payment information' --repeat-each=2 --retries=0
```

Both focused runs passed. Two consecutive service runs each passed all 242 implemented scenarios with retries disabled. Both type checks and all 33 onboarding package tests passed. Generation counted 93 of 335 scenarios with placeholder steps, down from 94.

## Scoped Vette review

Approved in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Change submission requires an existing employee submission in the active organization. The original reference cannot serve as a change reference.
- Receipts are append-only and tenant-scoped. A unique key preserves the first receipt through repeated submissions of the same change. The test retries at a later time and verifies the original submission receipt persists.
- The employee can look up a change receipt by its reference. An administrator or a context from a different organization cannot read it.
