# Propose a change to contractor terms

The scenario initially failed at a `Needs implementation` step. An authorized administrator can record proposed changes to the scope or compensation of published contractor terms. The proposal displays the published baseline alongside the changes and identifies approval, signature, and effective timing as unresolved.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Propose a change to contractor terms' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 154 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 181 scenarios with placeholder steps out of 335 total.

## Scoped Vette review

Approved for recording and reviewing a proposed contractor term change. Reviewed against nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Proposal and read permissions are separate. Organization filters, forced row-level security, and a composite foreign key constrain proposals to their published baseline. The scenario tests denial for unpublished terms, unauthorized access, and a cross-organization read.
- The service validates proposed compensation using the same rules as the draft. It rejects a proposal with no actual change and stores changed values separately from the baseline.
- The test verifies that the contractor continues to see the published scope and compensation after an administrator records a proposal. This review covers internal proposal preparation. Contractor delivery, approval, and execution remain outside the verified scope.
