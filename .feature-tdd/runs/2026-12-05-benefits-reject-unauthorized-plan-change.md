# Reject an unauthorized change to plan terms

The service scenario initially failed at a `Needs implementation` step. An administrator with ordinary enrollment publishing permission receives a forbidden result when attempting to publish amended terms against an existing offer. The employee can still read the original terms. The acceptance test also exercises a successful publication by an administrator with both permissions.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Reject an unauthorized change to plan terms' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 142 implemented service scenarios. Retries were disabled. Both type checks and all 42 workforce tests passed. Generation found 193 scenarios with placeholder steps out of 335 total. The suite runs selected generated spec locations and used the configured test database, worker account, and mail service.

## Scoped Vette review

Approved for the service permission check and protection of existing enrollment records. Reviewed against nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Ordinary publishing permission alone cannot publish a targeted amendment. The dedicated permission is checked before the service queries the underlying offer.
- The database query requires a visible prior offer in the same organization, for the same employee and plan name, with a different plan document reference. A nonexistent target is rejected. The app role has insert and select grants on the offers table.
- Successful publication creates a separate offer. The test reads the revised reference and verifies the original is still intact. The review covers recorded employee enrollment offers. Governance and approval of the plan document itself are handled outside this operation.
