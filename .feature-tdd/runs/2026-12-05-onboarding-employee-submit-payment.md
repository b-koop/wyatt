# Submit payment information

The scenario originally failed with `Needs implementation`. An authorized employer requests payroll information for a prepared employee. The linked employee submits an opaque reference and can see when Wyatt recorded receipt. Payroll provider verification and payroll effective dates remain outside this receipt workflow.

```sh
DATABASE_URL="$DATABASE_OWNER_URL" pnpm --filter @wyatt/onboarding migrate
pnpm --filter @wyatt/onboarding typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/onboarding test
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Submit payment information' --repeat-each=2 --retries=0
```

The first package test run exposed a migration race between concurrent integration tests on the shared database. Applying migrations once before running the package tests resolved the setup failure and all 33 package tests passed. Both type checks passed.

Both focused runs passed. Two consecutive service runs each passed all 241 implemented scenarios with retries disabled. Generation counted 94 of 335 scenarios with placeholder steps, down from 95.

## Scoped Vette review

Approved for request authorization, employee submission, and receipt status in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Requests require an authorized employer user and an existing onboarding plan. The acceptance test checks that the employee cannot create their own request or submit before the employer requests information.
- Submission and lookup use the authenticated employee principal and organization. The acceptance test covers a different user and cross-organization submission. Row-level security applies organization scope to the stored record.
- Validation restricts intake to a UUID reference. A retry preserves the original receipt timestamp, and a different reference cannot overwrite the initial submission. The employee status response contains only the request status and receipt timestamp when available.
