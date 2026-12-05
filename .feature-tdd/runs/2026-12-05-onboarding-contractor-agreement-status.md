# Review the agreement status

The scenario originally failed with `Needs implementation`. An authorized administrator and the linked contractor can read a published agreement's pending response status. The view identifies the contractor as the next responsible party.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Review the agreement status' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive service runs each passed all 229 implemented scenarios with retries disabled. Both type checks and all 42 workforce package tests passed. Generation counted 106 of 335 scenarios with placeholder steps, down from 107.

## Scoped Vette review

Approved for the published agreement's next responsible party in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Status requires a published agreement in the organization and either the existing administrative read permission or the linked contractor account. Acceptance tests unpublished, unlinked, and cross-organization reads.
- Both parties receive the same status. The response exposes only the draft identifier, response status, and next responsible party. Its scope is the pending contractor response.
