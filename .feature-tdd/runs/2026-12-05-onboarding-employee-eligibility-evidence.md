# Provide requested identity or work-eligibility evidence

The scenario originally failed with `Needs implementation`. The linked employee submits an opaque reference against a requested evidence item. The responsible reviewer records whether the evidence is complete or needs correction. The scope covers evidence reference intake and manual review.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Provide requested identity or work-eligibility evidence' --repeat-each=2 --retries=0
pnpm --filter @wyatt/onboarding typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/onboarding test
```

Both focused runs passed. Two consecutive service runs each passed all 239 implemented scenarios with retries disabled. Both type checks and all 33 onboarding package tests passed. Generation counted 96 of 335 scenarios with placeholder steps, down from 97.

## Scoped Vette review

Approved for employee evidence references and reviewer disposition in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Request creation requires the evidence-review permission and a prepared employee plan. The submitter is the employee on that plan. Acceptance denies another account and verifies an identical retry.
- The requesting reviewer is the responsible principal. Review and access to the document reference require the reviewer role and matching organization. Acceptance denies employee and cross-organization reads.
- Review requires an existing submission. Acceptance verifies both outcomes and preserves the correction reason in the reviewer view.
