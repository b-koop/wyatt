# Review an employee agreement's progress

The scenario initially failed at a `Needs implementation` step. A workforce progress record links to an employee profile and tracks review and response independently. A missing status appears as `unknown`. A partial update records the new status while retaining the other status.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep "Review an employee agreement's progress" --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 145 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 190 scenarios with placeholder steps out of 335 total. The PostgreSQL fixture applied the new migration and removed progress rows before deleting the employee.

## Scoped Vette review

Approved for recording and reading current employee agreement progress. Reviewed against nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Writing and reading progress require separate workforce permissions. The row policy and the employee profile foreign key scope agreement progress to the organization. The scenario covers forbidden operations, a nonexistent employee profile, and a cross-organization read.
- Updates check the expected revision atomically. The scenario records a response status, rejects a stale update, and confirms the current record still contains the earlier review status.
- The response covers administrative progress. Approval requirements, signatures, and contract effectiveness are outside the verified scope.
