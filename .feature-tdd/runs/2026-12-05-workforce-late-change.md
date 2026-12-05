# Correct a change entered after its effective date

The scenario initially failed at a `Needs implementation` step. An authorized administrator can enter the business decision date for a late workforce status change. Permitted reviewers can read the decision date, effective date, entry timestamp, and the scheduled assignment IDs identified for review when the change was recorded.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Correct a change entered after its effective date' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both targeted runs passed. Two consecutive runs of the implemented service suite each passed all 117 scenarios. All four runs used retries disabled. The workforce and service type checks and all 42 workforce package tests passed, including the PostgreSQL tests. Generation found 117 implemented service scenarios and 218 scenarios with placeholder steps.

## Scoped Vette review

Approved for recording a late effective end to a worker relationship and identifying existing scheduled assignments for review. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Existing write and history permissions govern access. The acceptance scenario denies an unauthorized write and rejects an invalid calendar date before any history is added.
- The migration accepts existing history entries without late-entry details and checks that a dated decision is on or before entry and that the effective date precedes entry.
- The status update and history evidence share the organization transaction. The event captures only scheduled assignments for the same organization and profile from the effective date onward. The scenario verifies that the captured ID matches the existing assignment and that replay leaves a single history entry.
- The authorized recorder supplies the approved decision date. The snapshot identifies assignments for human review. Other downstream systems or later changes to the schedule require separate policy and evidence.
