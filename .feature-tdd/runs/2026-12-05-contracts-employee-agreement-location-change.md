# Correct an employee agreement after a location change

The scenario initially failed at a `Needs implementation` step. An authorized reviewer can compare an agreement draft's stated location with the employee's current work location. A difference flags location-specific terms for review. Correction steps, approval requirements, and signature process remain unknown.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Correct an employee agreement after a location change' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 160 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 175 scenarios with placeholder steps out of 335 total.

## Scoped Vette review

Approved for the read-only location review. Reviewed against nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- A dedicated permission gates the comparison. The service derives the employee from the stored agreement within the caller's organization. The test rejects an unauthorized call and a cross-organization read.
- The review reuses the workforce profile lookup as of the execution date. The scenario checks a match before the recorded assignment change and a mismatch afterward.
- The response contains location and review metadata. The scenario verifies that the draft terms and workflow progress stay intact. Applying corrections and determining jurisdiction-specific terms are outside the verified scope.
