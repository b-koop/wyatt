# Resolve an onboarding task that cannot be completed

The scenario originally failed with `Needs implementation`. An employee can report a problem against a required action. The preparer responsible for the employee's plan can retrieve the report and record the next step and whether the blocker affects the start. The linked employee can retrieve that response.

```sh
DATABASE_URL="$DATABASE_OWNER_URL" pnpm --filter @wyatt/onboarding migrate
pnpm --filter @wyatt/onboarding typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/onboarding test
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Resolve an onboarding task that cannot be completed' --repeat-each=2 --retries=0
```

Both focused runs passed. Two consecutive service runs each passed all 250 implemented scenarios with retries disabled. Both type checks and all 33 onboarding package tests passed. Generation counted 85 of 335 scenarios with placeholder steps, down from 86.

## Scoped Vette review

Approved for task blocker reporting and follow-up in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Submission is scoped to the signed-in employee's existing plan and a required action without completed progress. The test covers an unrelated account and a nonexistent action.
- The report is routed to the preparer recorded by the plan. A response requires the current preparation permission, assignment to the report, and the active organization.
- Identical reports and replies can be retried. A conflicting reply cannot overwrite the recorded disposition. The employee sees the assigned next step and start impact through a separate read.
