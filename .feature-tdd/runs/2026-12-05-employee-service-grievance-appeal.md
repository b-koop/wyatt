# Assign an appeal to an uninvolved decision maker

The scenario initially failed with `Needs implementation`. The reporting employee can appeal a published grievance outcome with a stated appeal route. The assigned handler appoints a designated reviewer, who can read the appeal grounds, any new evidence, and the original decision.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Assign an appeal to an uninvolved decision maker' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 185 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 150 scenarios with placeholder steps out of 335 total, down from 151.

## Scoped Vette review

Approved for service-level submission, independent assignment, and reviewer access in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Submission requires the original reporter and a published outcome with an appeal route. A unique case key permits one submitted appeal. The acceptance test rejects an appeal before publication.
- Assignment requires the designated handler and assignment permission. The guarded update prevents replacing an existing assignment or selecting the original decision maker, case handler, or reporter. The assigning handler confirms the reviewer's broader independence.
- The review operation checks both review permission and assigned identity. Acceptance denies the original decision maker and a cross-organization reader and verifies the exact grounds, evidence, and source decision available to the reviewer. Private sanctions stay in the original restricted assessment projection.
