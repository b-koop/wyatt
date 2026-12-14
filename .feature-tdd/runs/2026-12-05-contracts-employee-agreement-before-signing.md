# Review an employee agreement before signing

The scenario initially failed at a `Needs implementation` step. After publication, the linked employee can see the proposed role, work location, terms, and response status. The service refers signature sequence to the agreement and leaves legal effect for assessment.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Review an employee agreement before signing' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 159 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 176 scenarios with placeholder steps out of 335 total.

## Scoped Vette review

Approved for in-service publication and linked employee review. Reviewed against nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- A dedicated permission and the employee agreement send approval gate govern publication. The scenario confirms that configured review pending approval prevents access to the draft.
- The employee view requires a publication and a matching account link within the same organization. The test rejects unpublished, unlinked, and cross-organization reads.
- Initial publication and the transition from unknown to awaiting response occur atomically. Repeated publication leaves one publication and revises progress only once. The service exposes the recorded response status and the proposed terms. External delivery, signing, and determining legal effect are outside the verified scope.
