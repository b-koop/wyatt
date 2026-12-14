# Return equipment at engagement end

The scenario originally failed with `Needs implementation`. At the effective engagement end, the assigned contractor can record the equipment handoff and see whether it is awaiting receipt or has been received. An authorized receiver records the new custody location and inventory disposition.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Return equipment at engagement end' --repeat-each=2 --retries=0
pnpm --filter @wyatt/access typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/access test
```

Both focused runs passed. Two consecutive service runs with retries disabled each passed all 209 implemented scenarios. Both type checks and the access integration test passed. Generation counted 126 of 335 scenarios with placeholder steps, down from 127.

## Scoped Vette review

Approved for recording the handoff and receiving equipment into organization custody in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The handoff is scoped to the existing assignment, effective separation, and signed-in assignee. Acceptance denies premature, wrong-account, and cross-organization handoffs.
- The unique assignment key and tenant row-level security protect the original report. A retry after receipt returns success and the acceptance test confirms the first timestamp remains visible.
- Custody changes through the existing authorized receipt operation. Acceptance verifies that a pending handoff retains assigned custody and the receipt records organization custody with the correct location and disposition.
