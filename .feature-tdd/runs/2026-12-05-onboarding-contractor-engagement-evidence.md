# Submit requested engagement evidence

The scenario originally failed with `Needs implementation`. The organization requests engagement-specific evidence. The linked contractor submits document references for the requested items, and the requesting reviewer records completion or a correction reason.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Submit requested engagement evidence' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive service runs each passed all 231 implemented scenarios with retries disabled. Both type checks and all 42 workforce package tests passed. Generation counted 104 of 335 scenarios with placeholder steps, down from 105.

## Scoped Vette review

Approved for evidence-reference submission and reviewer disposition in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The same linked-account checks used for contractor details enforce the submitter and organization. Requests distinguish evidence references from other details. Acceptance rejects submission by another account and submission through the detail operation.
- Evidence review requires the designated permission, original requester, and an existing submission. Acceptance rejects premature review and review by the contractor and checks cross-organization isolation.
- A review records a complete or needs-correction result. Acceptance verifies both outcomes, the stored reason, and that a second decision cannot overwrite the first.
