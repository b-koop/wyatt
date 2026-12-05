# Review access after an engagement change

The scenario originally failed with `Needs implementation`. A reviewer records the purpose of the revised engagement and compares current access with explicitly selected approved scopes. The result records retained access and flags access without approval for the revised purpose.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Review access after an engagement change' --repeat-each=2 --retries=0
pnpm --filter @wyatt/access typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/access test
```

Both focused runs passed. Two consecutive service runs with retries disabled each passed all 206 implemented scenarios. Both package type checks and the access integration test passed. Generation counted 129 of 335 scenarios with placeholder steps, down from 130.

## Scoped Vette review

Approved for submission, scope comparison, and review evidence in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Submission requires a dedicated permission. Each selected scope must match the contractor, organization, revised purpose, and approval window. The scenario denies unauthorized submission, an unrelated purpose, and a different organization.
- The current access list comes from the existing entitlement registry and respects prior revocation and separation. The test covers retained access, an obsolete entitlement, and a newly approved entitlement that has yet to be provisioned.
- Submission records a single snapshot per organization, contractor, and change reference. A duplicate fails without overwriting the review, and acceptance confirms that the access list stays intact after the review.
