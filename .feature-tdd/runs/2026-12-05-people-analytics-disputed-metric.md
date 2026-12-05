# Resolve a disputed metric definition before release

The scenario originally failed with `Needs implementation`. The analyst's turnover draft identifies the selected definition and reporting period and routes the disagreement to the designated owner. The draft withholds comparison while owner review is pending. This scenario covers preparation and routing to review.

```sh
DATABASE_URL="$DATABASE_OWNER_URL" pnpm --filter @wyatt/workforce migrate
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Resolve a disputed metric definition before release' --repeat-each=2 --retries=0
```

Both focused runs passed. Two consecutive service runs each passed all 266 implemented scenarios with retries disabled. Both type checks and all 42 workforce package tests passed. Generation counted 69 of 335 scenarios with placeholder steps, down from 70.

## Scoped Vette review

Approved for dispute recording and owner routing in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Preparation requires a dedicated permission, a valid date range, and two distinct definitions. The output keeps the period and selected definition alongside the comparison restriction.
- The dispute is immutable for a report identifier. Identical retries succeed and conflicting definitions cannot replace the queued draft.
- The review queue requires both assignment and review permission in the active organization. The test verifies the assigned owner's queue and cross-organization isolation.
