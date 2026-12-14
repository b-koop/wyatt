# Ask for help when a mobility request has no status

The scenario initially failed with `Needs implementation`. A worker can ask for an update on a pending mobility proposal. The request is linked to the responsible intake account and appears in that account's service queue. The worker's mobility request stays pending.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Ask for help when a mobility request has no status' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 194 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 141 scenarios with placeholder steps out of 335 total, down from 142.

## Scoped Vette review

Approved for service-level worker follow-up and owner queue access in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The request checks the originating worker and organization. The destination comes from the recorded intake owner. A unique proposal key makes retries reuse the original follow-up record. Acceptance verifies the original timestamp and denies another account.
- Only the responsible intake account sees its follow-up in the service queue. The composite foreign key and forced organization isolation apply to the new record.
- The write records a follow-up without changing the proposal. Acceptance verifies pending status and confirms the worker still receives the guidance about permission. Delivery is verified through the service queue.
