# Ask why requested personal or business data is needed

The scenario originally failed with `Needs implementation`. A linked contractor can ask for the purpose of a specific engagement information request. The receipt identifies the responsible administrator and shows the explanation is pending. The administrator sees the pending question on the original request.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Ask why requested personal or business data is needed' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive service runs each passed all 235 implemented scenarios with retries disabled. Both type checks and all 42 workforce package tests passed. Generation counted 100 of 335 scenarios with placeholder steps, down from 101.

## Scoped Vette review

Approved for a contractor's question and visibility of the pending explanation in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The write verifies the request kind, organization, and linked contractor account. Acceptance denies an unrelated account and a cross-organization request.
- A retry preserves the initial question time and returns the same responsible administrator and pending status. The update affects the purpose question timestamp.
- The existing responsible administrator view exposes the question as a status. Acceptance checks that the information remains marked missing and verifies the exact result fields.
