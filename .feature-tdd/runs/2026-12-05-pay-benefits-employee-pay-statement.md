# Review a pay statement

The scenario originally failed with `Needs implementation`. An authorized publisher records a pay statement for an employee after payroll completion is confirmed. The employee can retrieve their earnings, deductions, net pay, and any details supplied by the employer.

```sh
DATABASE_URL="$DATABASE_OWNER_URL" pnpm --filter @wyatt/finance migrate
pnpm --filter @wyatt/finance typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/finance test
pnpm exec bddgen test
pnpm exec playwright test --project=service 'pay-and-benefits/employee.feature.spec.js' --grep 'Review a pay statement' --repeat-each=2 --retries=0
```

Both focused runs passed. Two consecutive service runs each passed all 260 implemented scenarios with retries disabled. Both type checks and all 31 finance package tests passed. Generation counted 75 of 335 scenarios with placeholder steps, down from 76.

## Scoped Vette review

Approved for pay statement publication and employee access in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Publication requires a payroll publication permission and recorded completion for the same organization. The test denies publication before completion and by the employee.
- Amounts use integer minor units. The service rejects net pay that differs from the earnings total minus deductions. An identical retry succeeds and a replacement conflicts.
- Reads require both the active organization and recipient principal. The test checks another account and a cross-organization context and verifies the optional employer instructions shown to the recipient.
