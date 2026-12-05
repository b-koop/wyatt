# Resolve missing commercial terms before work submission

The scenario originally failed with `Needs implementation`. For a contractor agreement with recorded commercial terms, invoice submission reports a missing rate or payment basis. An authorized administrator can see the same missing terms and record the agreed details. Once both are recorded, the invoice can enter the normal review workflow.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Resolve missing commercial terms before work submission' --repeat-each=2 --retries=0
pnpm --filter @wyatt/finance typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/finance test
```

Both focused runs passed. Two consecutive service runs each passed all 232 implemented scenarios with retries disabled. Both type checks and all 31 finance package tests passed. Generation counted 103 of 335 scenarios with placeholder steps, down from 104.

## Scoped Vette review

Approved for the contractor invoice submission gate and commercial terms readiness in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The gate uses recorded terms scoped to the organization, contractor, and agreement reference. The administrative read requires a separate permission. Acceptance rejects contractor writes and denies a cross-organization lookup.
- A shared transaction lock serializes terms recording and invoice submission for the same agreement. Readiness uses the most recent terms at the operation time and returns only missing field names.
- The acceptance scenario checks missing rate and payment basis, partial resolution, and successful submission of the same invoice after resolution. Agreements without recorded terms retain the existing invoice path.
