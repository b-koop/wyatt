# Apply an approved benefit deduction instruction

The scenario initially failed at a `Needs implementation` step. An authorized benefit administrator can issue a one-time deduction instruction against a recorded election. The workforce service records an applied deduction for the eligible pay period or a hold for an earlier period. Payroll can read the linked election, instruction, and period result.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Apply an approved benefit deduction instruction' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both targeted runs passed. Two consecutive runs of the implemented service suite each passed all 133 scenarios. All four runs used retries disabled. Both type checks and all 42 workforce tests passed, including PostgreSQL tests. Generation found 133 implemented service scenarios and 202 scenarios with placeholder steps.

## Scoped Vette review

Approved for recording and reconciling one-time benefit deductions in the workforce service. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Authorization, application, and read access use separate permissions and tenant-scoped records. Authorization ties the instruction to a recorded election and its effective date. The test checks each permission boundary.
- The result records integer minor units from the authorized instruction and retains a hold for a period ending before the effective date. Reconciliation reads expose the exact election, instruction, period, and amount or hold reason.
- The database permits at most one applied result per instruction and returns the persisted result when payroll retries the same period. The scenario verifies that applying to a second period cannot repeat the deduction. External payroll execution and recurring deduction schedules are separate workflows.
