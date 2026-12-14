# Review contractor profile details

The scenario initially failed at a `Needs implementation` step. An administrator with the account-link permission can associate a contractor workforce profile with a Wyatt principal. The linked contractor can read their work details, occupation, and engagement category and see which fields can be identified for correction.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Review contractor profile details' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both targeted runs passed. Two consecutive runs of the implemented service suite each passed all 118 scenarios. All four runs used retries disabled. The workforce and service type checks and all 42 workforce package tests passed, including the PostgreSQL tests. Generation found 118 implemented service scenarios and 217 scenarios with placeholder steps.

## Scoped Vette review

Approved for linked contractor self-service reads in the workforce module. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The organization and authenticated user principal establish the read scope. The scenario checks an unlinked account, use of the same principal in another organization, and a client principal.
- Linking requires a separate permission. Tenant-scoped keys, a composite profile foreign key, and forced row-level security govern the link. The scenario rejects an unauthorized link and a duplicate link.
- The exact self-service projection contains work details, occupation, engagement category, and the field identifiers. Internal identifiers and classification review evidence are outside the projection.
- This flow covers profile review. Submitting a correction is covered by a separate feature scenario.
