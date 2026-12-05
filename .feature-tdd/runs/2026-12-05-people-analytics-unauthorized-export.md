# Deny an export when report access is not authorized

The scenario originally failed with `Needs implementation`. A Workforce Planning analyst can prepare aggregate export drafts. An identifiable export request receives a generic forbidden result before the service reads report identifiers or prepares report rows.

```sh
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Deny an export when report access is not authorized' --repeat-each=2 --retries=0
```

Both focused runs passed. Two consecutive service runs each passed all 268 implemented scenarios with retries disabled. Both type checks and all 42 workforce package tests passed. Generation counted 67 of 335 scenarios with placeholder steps, down from 68.

## Scoped Vette review

Approved for the identifiable export denial in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The positive aggregate check establishes the analyst's allowed access before the test requests identifiable detail.
- The identifiable request receives the same forbidden response with valid-format and malformed identifiers. The result contains only the forbidden code and does not disclose report data or existence.
