# Correct a filed U.S. wage statement

The scenario originally failed with `Needs implementation`. The workflow covers a tax-year 2025 Form W-2 box 1 amount correction. The filer confirms the previously reported and corrected values, a separate approver authorizes the correction, and the filer records the external filing receipt. The correction record identifies Form W-2c and the applicable instructions. [2025 General Instructions for Forms W-2 and W-3](https://www.irs.gov/pub/irs-prior/iw2w3--2025.pdf)

```sh
DATABASE_URL="$DATABASE_OWNER_URL" pnpm --filter @wyatt/finance migrate
pnpm --filter @wyatt/finance typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/finance test
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Correct a filed U.S. wage statement' --repeat-each=2 --retries=0
```

Both focused runs passed. Two consecutive service runs each passed all 255 implemented scenarios with retries disabled. Both type checks and all 31 finance package tests passed. Generation counted 80 of 335 scenarios with placeholder steps, down from 81.

## Scoped Vette review

Approved for preserving review and filing provenance in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Confirmation requires a filer, the original statement reference, and distinct nonnegative integer amounts. Conflicting input for the same correction cannot overwrite the initial record.
- Approval requires a different principal with approval permission. Filing receipt recording requires the original filer and an existing approval. Identical retries preserve the first filing receipt.
- A separate reporting permission is required to read the correction. The acceptance test checks organization isolation and verifies the actor, timestamp, and references at each stage.
