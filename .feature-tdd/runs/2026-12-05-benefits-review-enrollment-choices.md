# Review choices during an enrollment period

The scenario initially failed at a `Needs implementation` step. An authorized publisher can provide a linked employee with a plan's options, eligibility terms, opening date, election deadline, and source document reference. The employee's review shows the published terms.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Review choices during an enrollment period' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both targeted runs passed. Two consecutive runs of the implemented service suite each passed all 125 scenarios. All four runs used retries disabled. Both type checks and all 42 workforce tests passed, including PostgreSQL tests. Generation found 125 implemented service scenarios and 210 scenarios with placeholder steps.

## Scoped Vette review

Approved for employee review of published enrollment terms. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Publication requires a dedicated permission and a linked employee profile in the organization. The test rejects a publisher without permission and an election deadline before opening.
- The read uses both the organization and the authenticated user's employee link. The scenario confirms that an unlinked account and the same identity in another organization cannot read the offer.
- The response contains only published terms, including the source document reference and option descriptions. The exact acceptance assertion excludes any coverage grant or eligibility decision. The publisher supplies the terms from the plan, and this review covers their presentation to the employee.
