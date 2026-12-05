# Review a failed transfer in the exception queue

The scenario initially failed at a `Needs implementation` step. The exception queue now shows unresolved pre-delivery failures. The authorized principal who reported the failure owns the item, and the next action reflects the recipient's recovery decision and the current grant.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Review a failed transfer in the exception queue' --repeat-each=2 --retries=0
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workflow test
```

Both targeted runs passed. Two consecutive runs of the implemented service suite each passed all 114 scenarios. All four runs used retries disabled. The service type check and all 11 workflow tests passed. Generation found 114 implemented service scenarios and 221 scenarios with placeholder steps.

## Scoped Vette review

Approved for reviewing unresolved, reported pre-delivery failures within the application. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The dedicated queue-read permission combines with tenant and participant predicates. The scenario verifies that a participant without the permission is denied, an unrelated reviewer sees no entries, and the recipient and owner can see the same exception metadata.
- A single query derives the queue from existing failure, grant, recovery, and delivery evidence. The test verifies that an acknowledged record stays out of the queue and a recovered delivery leaves the queue while the original failure evidence remains stored.
- The next action changes from confirming recovery to sending an approved recovery. An expired or revoked grant directs the owner to review the authorization. The scenario exercises the expiry boundary and all three actions.
