# Report a changed start date

The scenario originally failed with `Needs implementation`. The employee reports a revised start date and retrieves a receipt naming the onboarding plan preparer as the responsible contact. The assigned preparer can read the report. Confirmed dates and instructions continue to use the existing approval workflow.

```sh
DATABASE_URL="$DATABASE_OWNER_URL" pnpm --filter @wyatt/onboarding migrate
pnpm --filter @wyatt/onboarding typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/onboarding test
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Report a changed start date' --repeat-each=2 --retries=0
```

Both focused runs passed. Two consecutive service runs each passed all 248 implemented scenarios with retries disabled. Both type checks and all 33 onboarding package tests passed. Generation counted 87 of 335 scenarios with placeholder steps, down from 88.

## Scoped Vette review

Approved for employee submission, receipt retrieval, and employer routing in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Insertion binds the report to the employee's current plan and requires the prior date to match the effective date. Acceptance covers a stale prior date and malformed reported date.
- Reports are append-only and tenant-scoped. Retrying the same identifier and dates returns the original receipt. Reusing the identifier with a different date conflicts.
- The contact derives from the plan. Employer lookup requires both the current preparation permission and assignment to the report. Acceptance verifies that reporting leaves confirmed instructions intact.
