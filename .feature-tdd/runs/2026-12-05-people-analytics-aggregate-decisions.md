# Avoid treating an aggregate trend as an individual employment decision

The scenario originally failed with `Needs implementation`. An analyst presents an aggregate report as group decision support. An optional individual proposal reference has separate human and legal review records. The flow records review evidence and preserves the group-level presentation.

```sh
DATABASE_URL="$DATABASE_OWNER_URL" pnpm --filter @wyatt/workforce migrate
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Avoid treating an aggregate trend as an individual employment decision' --repeat-each=2 --retries=0
```

Both focused runs passed. Two consecutive service runs each passed all 269 implemented scenarios with retries disabled. Both type checks and all 42 workforce package tests passed. Generation counted 66 of 335 scenarios with placeholder steps, down from 67.

## Scoped Vette review

Approved for group presentation and distinct proposal review evidence in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Presentation requires its own permission. With no attached proposal, the report returns only group decision support and no individual action.
- Proposal review references are scoped by report and organization. Human and legal reviews require role-specific permission and different reviewers, separate from the submitting analyst.
- Acceptance verifies the pending state, one review alone, and both completed review records. The presentation remains group decision support after the reviews.
