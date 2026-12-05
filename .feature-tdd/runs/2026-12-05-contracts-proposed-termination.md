# Record a proposed agreement termination

The scenario initially failed at a `Needs implementation` step. An authorized administrator can record a proposed end date and reason against an existing agreement term. The proposal view shows the recorded and proposed dates separately and marks notice, final payment, and access as pending policy review.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Record a proposed agreement termination' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 149 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 186 scenarios with placeholder steps out of 335 total.

## Scoped Vette review

Approved for recording and reading a proposed agreement termination. Reviewed against nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Separate permissions protect proposal creation and reading. The foreign key and forced row-level security scope each proposal to its agreement term and organization. The scenario checks unauthorized requests, a nonexistent term, and a cross-organization read.
- The service validates the proposed date and reason. The scenario rejects an invalid calendar date and a blank reason, then reads the recorded reason and both dates.
- Inserting a proposal leaves worker status history empty and preserves the recorded term. The service records the proposal without dispatching notice, final payment, or access actions. Approval and execution are outside the verified scope.
