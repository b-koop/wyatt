# Complete the employee section of a United States work-authorization form

The employee onboarding scenario originally failed with `Needs implementation`. It now covers recording a reference for the employee's completed Form I-9 Section 1 on the first day of employment and retrieving its submission receipt. The form itself is handled through the employer's filing process. The receipt shows whether Section 2 remains with the employer.

```sh
DATABASE_URL="$DATABASE_OWNER_URL" pnpm --filter @wyatt/onboarding migrate
pnpm --filter @wyatt/onboarding typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/onboarding test
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Complete the employee section of a United States work-authorization form' --repeat-each=2 --retries=0
```

Both focused runs passed. Two consecutive service runs each passed all 245 implemented scenarios with retries disabled. Both type checks and all 33 onboarding package tests passed. Generation counted 90 of 335 scenarios with placeholder steps, down from 91.

## Scoped Vette review

Approved for recording and reading submission receipts in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Insertion requires the authenticated employee account linked to a profile with an applicable Form I-9 review and a first work date. The test denies submission without a review and from unrelated or cross-organization accounts.
- The receipt stores an opaque reference and timestamp under organization row-level security. The unique profile key keeps the first submission intact on retries.
- The receipt combines the employee timestamp with the current employer review status. The acceptance test covers the employer's pending and complete states and checks that neither changes the original timestamp.
