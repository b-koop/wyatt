# Correct a disputed election record

The scenario initially failed at a `Needs implementation` step. An employee can dispute their recorded election. An authorized reviewer can inspect the disputed choice and its plan reference, then record a correction to a published option. Both can read the decision alongside the original record.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Correct a disputed election record' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both targeted runs passed. Two consecutive runs of the implemented service suite each passed all 140 scenarios. All four runs used retries disabled. Both type checks and all 42 workforce tests passed, including PostgreSQL tests. Generation found 140 implemented service scenarios and 195 scenarios with placeholder steps.

## Scoped Vette review

Approved for recording a disputed election's corrected option and preserving its audit trail. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The employee account link governs submission and personal reads. Reviewer reads and decisions require a dedicated permission in the same organization. The test rejects unrelated submission and read requests and a decision without review permission.
- The correction must reference a different option from the original offer. The test rejects an unlisted option and a second decision. The dispute view displays the original option and effective date alongside the separately recorded correction and reason.
- Acceptance evidence exercises the corrected-option path. The decision contract also supports upholding the original election with a review path. Applying a correction downstream to coverage or payroll is outside this verification.
