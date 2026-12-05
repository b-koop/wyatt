# Restrict a small-group result before sharing

The scenario originally failed with `Needs implementation`. An authorized analyst can prepare a workforce table draft that omits groups below the selected threshold and withholds the total whenever a group is suppressed. The default and minimum group size is five. Each draft requires disclosure review before release.

```sh
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Restrict a small-group result before sharing' --repeat-each=2 --retries=0
```

Both focused runs passed. Two consecutive service runs each passed all 264 implemented scenarios with retries disabled. Both type checks and all 42 workforce package tests passed. Generation counted 71 of 335 scenarios with placeholder steps, down from 72.

## Scoped Vette review

Approved for preparing a small-group-protected draft in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Preparation requires a dedicated permission. The threshold cannot be lowered below five, and duplicate groups or malformed counts are rejected.
- A suppressed group's label and count are absent from the draft. Withholding the original total prevents direct subtraction from the values released in that draft.
- Even when every group meets the threshold, the draft still requires disclosure review. The safeguard addresses the supplied table and leaves cross-release inference to that review.
