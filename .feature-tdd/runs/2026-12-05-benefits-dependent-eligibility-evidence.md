# Provide dependent eligibility evidence

The scenario initially failed at a `Needs implementation` step. An employee who elects an option requiring a dependent declaration can submit it through the workforce service. An authorized reviewer can accept the declaration or request more information. The employee can read the review status and reason, while coverage remains unconfirmed.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Provide dependent eligibility evidence' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both targeted runs passed. Two consecutive runs of the implemented service suite each passed all 129 scenarios. All four runs used retries disabled. Both type checks and all 42 workforce tests passed, including PostgreSQL tests. Generation found 129 implemented service scenarios and 206 scenarios with placeholder steps.

## Scoped Vette review

Approved for dependent declarations and their review in the workforce service. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Only the linked employee can submit evidence for their election, and the selected option must require it. Reviewer access requires a dedicated permission. The scenario checks unauthorized submission, reviewer access without permission, and an unlinked read of a known evidence ID.
- The declaration and review are distinct records. A supplemental declaration can receive a separate decision while the earlier request for more information remains visible. The exact employee projection includes review status, reason, and unconfirmed coverage.
- An evidence requirement holds the election pending confirmation. The test verifies that accepting evidence leaves confirmation pending. The service path covers declarations. Document uploads and effective coverage confirmation are separate workflows.
