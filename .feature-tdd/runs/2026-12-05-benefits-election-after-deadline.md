# Submit an election after the deadline

The scenario initially failed at a `Needs implementation` step. After the published deadline, the service returns whether the election is unavailable or requires authorized exception review. Plans with no published late-election option use the unavailable response.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Submit an election after the deadline' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both targeted runs passed. Two consecutive runs of the implemented service suite each passed all 127 scenarios. All four runs used retries disabled. Both type checks and all 42 workforce tests passed, including PostgreSQL tests. Generation found 127 implemented service scenarios and 208 scenarios with placeholder steps.

## Scoped Vette review

Approved for enforcing the election deadline and reporting the plan's late-election policy to the assigned employee. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The insert enforces the published inclusive deadline. The acceptance scenario records an election on the cutoff date and verifies that an attempt to change it the next day leaves the original choice intact.
- The response takes the policy and deadline from the employee's own published offer. The test checks both policy outcomes and verifies that an unlinked caller learns neither.
- The exception response directs the employee to the plan administrator. Evaluating or granting the exception is outside this scenario.
