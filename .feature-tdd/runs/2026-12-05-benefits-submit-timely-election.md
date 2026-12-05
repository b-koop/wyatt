# Submit a timely valid election

The scenario initially failed at a `Needs implementation` step. An employee can select a published option from their assigned enrollment offer during the configured period. The receipt shows the selected option, submission time, effective date, and whether confirmation is pending.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Submit a timely valid election' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both targeted runs passed. Two consecutive runs of the implemented service suite each passed all 126 scenarios. All four runs used retries disabled. Both type checks and all 42 workforce tests passed, including PostgreSQL tests. Generation found 126 implemented service scenarios and 209 scenarios with placeholder steps.

## Scoped Vette review

Approved for initial election submission and the employee receipt. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The election insert checks the assigned employee, published offer, dates, and option in a single database operation. The acceptance scenario rejects missing or unlisted options, a submission after the deadline, and a repeat that attempts to replace the first choice.
- Effective date and confirmation status derive from the published offer. The scenario exercises both pending confirmation and recording without a confirmation requirement. The receipt carries no coverage activation.
- The receipt is scoped to the employee's account link and organization. The test denies an unlinked account a read of the receipt. Earlier offers without election terms still support review. Recording final confirmation and handling authorized exceptions are separate workflows.
