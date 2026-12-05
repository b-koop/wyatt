# Provide an authorized onboarding status report

The scenario originally failed with `Needs implementation`. A permitted administrator can obtain organization-level counts of employees with prepared onboarding and their completed, outstanding, and blocked actions.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Provide an authorized onboarding status report' --repeat-each=2 --retries=0
pnpm --filter @wyatt/onboarding typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/onboarding test
```

Both focused runs passed. Two consecutive service runs each passed all 224 implemented scenarios with retries disabled. Both type checks and all 33 onboarding package tests passed. Generation counted 111 of 335 scenarios with placeholder steps, down from 112.

## Scoped Vette review

Approved for service-level aggregate reporting in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The report requires a dedicated permission and summarizes only the organization in the execution context. Acceptance verifies permission denial and that a different organization sees zero counts.
- The report exposes exactly four aggregate counts. The scenario seeds task names, instructions, and an employment approval reference, then checks the exact shape and denies individual progress access under report permission alone.
- Aggregation uses the existing as-of status selection and defaults tasks without a recorded status to outstanding. Acceptance verifies historical and current totals.
