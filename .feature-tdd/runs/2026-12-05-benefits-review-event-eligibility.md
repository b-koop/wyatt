# Review eligibility for a benefit event

The scenario initially failed at a `Needs implementation` step. An administrator can record a worker status event's eligibility assessment against the governing plan. Authorized readers can see the outcome, effective date, rationale, and plan document reference.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Review eligibility for a benefit event' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both targeted runs passed. Two consecutive runs of the implemented service suite each passed all 137 scenarios. All four runs used retries disabled. Both type checks and all 42 workforce tests passed, including PostgreSQL tests. Generation found 137 implemented service scenarios and 198 scenarios with placeholder steps.

## Scoped Vette review

Approved for recording and reading an administrative eligibility assessment for a worker status change. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The write requires a dedicated permission and verifies that the status event and governing enrollment belong to the same employee and organization. The scenario rejects an unauthorized write and an unknown event.
- The read requires a separate permission and includes the governing plan document reference. The test checks the exact result and confirms that a second review leaves the original assessment intact.
- The assessment records the administrator's decision and rationale. The acceptance test verifies that coverage remains unconfirmed and the original published plan terms still read back exactly.
