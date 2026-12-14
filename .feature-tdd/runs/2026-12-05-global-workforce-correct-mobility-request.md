# Correct the dates or location in a pending mobility request

The scenario initially failed with `Needs implementation`. Workers can submit corrected dates or a corrected location on their own pending mobility request. The original plans and reviewer responses remain available in the history. A linked replacement contains the corrected plans and new review tasks.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Correct the dates or location in a pending mobility request' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 193 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 142 scenarios with placeholder steps out of 335 total, down from 143.

## Scoped Vette review

Approved for service-level correction, historical reads, and rerouting in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The worker must own the pending request. The case row lock coordinates corrections with approval and handoff updates. The existing unique predecessor key prevents duplicate successors. Acceptance rejects a different account, a duplicate correction, and approval on the superseded request.
- The successor and all affected country and topic tasks commit atomically. The history preserves the previous plans and reviewer responses. Acceptance reads the corrected plans through both the worker and reviewer services and confirms the prior answer remains on the old request.
- The tested correction changes the dates and physical location within the same destination. The routing logic also includes both destinations when the country changes. Existing engagement and work-pattern facts carry forward.
