# Investigate a transfer without acknowledgement

The scenario first failed at a `Needs implementation` step. A receiving party can now agree to a review deadline. At that deadline, an unacknowledged transfer appears as unresolved with an action to confirm receipt with the recipient. Only the assigned recipient can record acknowledgement.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Investigate a transfer without acknowledgement' --repeat-each=2 --retries=0
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workflow test
```

Both targeted runs passed. Two consecutive runs of the 109 implemented service scenarios each passed all 109 tests. All four runs used retries disabled. The service type check and all 11 workflow tests passed. Generation found 109 implemented service scenarios and 226 scenarios with placeholder steps.

## Scoped Vette review

Approved for outstanding transfers in the application's recipient inbox. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Outstanding results require participant access and the result-read permission. The acceptance test checks the exact metadata returned at the deadline. Tenant predicates and the acknowledgement table's row-level policy protect organization boundaries.
- The test checks that the transfer is absent before the review deadline, appears exactly at the deadline, and is removed once the recipient acknowledges it. It also verifies that the sender cannot record acknowledgement with the recipient permission.
- The acknowledgement insert checks the recipient and send time. Its primary key prevents duplicate acknowledgements. The result uses the persisted acknowledgement timestamp.
- Partner transport and partner-specific acknowledgement rules remain outside the verified application inbox flow.
