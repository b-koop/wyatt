# Change a U.S. retirement salary deferral

The scenario initially failed at a `Needs implementation` step. An authorized administrator registers permitted deferral terms for a recorded retirement election and payroll date. The linked employee can then record a rate that follows those terms and read a receipt with the effective payroll date.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Change a U.S. retirement salary deferral' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both targeted runs passed. Two consecutive runs of the implemented service suite each passed all 131 scenarios. All four runs used retries disabled. Both type checks and all 42 workforce tests passed, including PostgreSQL tests. Generation found 131 implemented service scenarios and 204 scenarios with placeholder steps.

## Scoped Vette review

Approved for recording a percentage deferral against administrator-provided U.S. retirement terms and returning the employee receipt. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The database write checks the employee link, authorized payroll date, requested tax treatment, and the configured cap using integer basis points. The scenario rejects a rate above the cap and a tax treatment outside the published terms.
- Registering terms requires a dedicated permission. The employee can read only their own receipt. Append-only records preserve the registered terms and prevent a second submission from overwriting a recorded change for the same payroll date.
- The receipt identifies the source policy and records a scheduled instruction. The administrator supplies the applicable plan and legal constraints. Statutory annual-limit calculation, payroll execution, and fixed-dollar changes are outside this review.
