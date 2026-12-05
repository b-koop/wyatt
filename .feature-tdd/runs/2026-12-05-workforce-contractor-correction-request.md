# Request correction of inaccurate contractor information

The scenario initially failed at a `Needs implementation` step. A linked contractor can submit a proposed correction and track it while it is pending. A record owner with the dedicated review permission can read pending requests for the profile.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Request correction of inaccurate contractor information' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both targeted runs passed. Two consecutive runs of the implemented service suite each passed all 119 scenarios. All four runs used retries disabled. The workforce and service type checks and all 42 workforce package tests passed, including the PostgreSQL tests. Generation found 119 implemented service scenarios and 216 scenarios with placeholder steps.

## Scoped Vette review

Approved for submitting and reading pending contractor correction requests. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Submission resolves the contractor profile from the authenticated account link. The acceptance scenario denies unlinked submission and a read of a known request ID by an unlinked account. Record-owner review requires its own permission and stays within the current organization.
- The request stores a proposed value with its field and submission time. Application validation restricts corrections to the fields shown as correctable and rejects blank values. The test verifies that the profile retains its original value while review is pending.
- Keys permit one request per profile and field in this pending workflow. The test verifies that a repeat cannot replace the first proposal. Issuing and applying a decision remains a separate workflow.
