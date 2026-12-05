# Route a proposed new-country work arrangement for local review

The scenario initially failed with `Needs implementation`. People Operations can record reported work-arrangement facts and retain a pending review status. The service creates payroll, tax, social security, immigration, and employment questions for both reported countries, assigned to designated owners.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Route a proposed new-country work arrangement for local review' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 188 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 147 scenarios with placeholder steps out of 335 total, down from 148.

## Scoped Vette review

Approved for proposal intake and service task routing in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- A single statement creates the proposal and all ten local review tasks. Missing designations prevent creation. The database keys ensure one owner and one task per country and review topic.
- Tenant isolation applies to owners, proposals, and tasks. The acceptance test denies intake without permission and access for an unassigned reviewer. A designated reviewer sees only their assigned tasks.
- The organization designates qualified owners. Verification covers routing and retrieval by proposal ID through service operations. The returned status is pending local review.
