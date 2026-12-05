# Provide requested contractor or business details

The scenario originally failed with `Needs implementation`. An authorized administrator requests information for a linked contractor profile. The contractor submits a requested value and the responsible administrator can identify fields still missing.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Provide requested contractor or business details' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive service runs each passed all 230 implemented scenarios with retries disabled. Both type checks and all 42 workforce package tests passed. Generation counted 105 of 335 scenarios with placeholder steps, down from 106.

## Scoped Vette review

Approved for engagement-specific field requests, linked contractor submission, and responsible administrator status review in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The application checks request permission and the profile link. Submission matches the linked contractor and organization. Acceptance denies submission from a different principal and verifies a repeated identical submission preserves the first value.
- The status view is scoped to the requesting administrator and organization. Acceptance checks another administrator and another organization.
- The read returns requested field names and submission status. The fixture supplies engagement-specific fields and verifies exactly one missing field after a partial submission.
