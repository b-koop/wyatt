# Hold an instruction with an invalid effective date

The scenario initially failed at a `Needs implementation` step. When a deduction instruction is presented for a payroll period ending before its effective date, the service records a hold and surfaces an effective-date review in the authorizing owner's queue. The record for the held period has no applied amount.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Hold an instruction with an invalid effective date' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both targeted runs passed. Two consecutive runs of the implemented service suite each passed all 136 scenarios. All four runs used retries disabled. Both type checks and all 42 workforce tests passed, including PostgreSQL tests. Generation found 136 implemented service scenarios and 199 scenarios with placeholder steps.

## Scoped Vette review

Approved for routing unresolved effective-date holds to the authorizing owner through the workforce service queue. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The queue is scoped by organization, authorization permission, and the persisted authorizing principal. The test denies access without permission and excludes a different principal with the permission.
- The test verifies that a retry keeps the original held result and does not create a deduction in a different period. Payroll can subsequently apply the unchanged authorized amount to the valid period. The hold leaves the unresolved queue while its historical period record remains available.
- Routing uses the owner queue. External notification and a separate intake for records without authorization are outside this service check.
