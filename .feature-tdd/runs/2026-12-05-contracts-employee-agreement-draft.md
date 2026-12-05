# Prepare an employee agreement for review

The scenario initially failed at a `Needs implementation` step. An administrator can record a proposed role, stated work location, and proposed terms for an existing employee profile. The draft is available for internal review, and the agreement progress starts at preparing with no known response.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Prepare an employee agreement for review' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 158 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 177 scenarios with placeholder steps out of 335 total.

## Scoped Vette review

Approved for recording and reviewing the employee agreement draft. Reviewed against nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Draft recording and reading require separate permissions. A progress-only reader cannot see proposed terms. The query filters, foreign key, and forced row-level security scope the draft to its organization. The scenario checks unauthorized creation and reading, an unknown employee, and a cross-organization read.
- A blank location is rejected. The draft and its progress record share one organization transaction. The scenario reads back the draft fields and verifies the initial progress for the same agreement.
- The service records the location as stated and returns a draft for internal review. Sending, signing, and determining legal requirements for the work location are outside the verified scope.
