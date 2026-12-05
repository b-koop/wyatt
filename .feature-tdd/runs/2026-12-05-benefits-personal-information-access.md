# Access only personal benefit information

The scenario initially failed at a `Needs implementation` step. The feature now exercises the existing enrollment, election, and dependent eligibility evidence operations with two separately linked employees in the same organization. One employee can see their own benefit information and receives no data about the other employee's records.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Access only personal benefit information' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both targeted runs passed. Two consecutive runs of the implemented service suite each passed all 132 scenarios. All four runs used retries disabled. Both type checks and all 42 workforce tests passed, including PostgreSQL tests. Generation found 132 implemented service scenarios and 203 scenarios with placeholder steps.

## Scoped Vette review

Approved for employee self-service benefits and dependent evidence privacy in the service. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The scenario verifies a successful own-record read and attempts reads with the other employee's actual enrollment, election, and evidence IDs. Each unrelated self-service read returns only the unavailable error.
- The employee evidence response contains the review and coverage status. The declaration is available through the reviewer operation with separate authority. The test asserts the exact employee evidence projection and the denial for the reviewer operation.
- The coverage reuses the existing organization- and account-scoped service paths. No production behavior changes were required for this scenario.
