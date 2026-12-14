# Select only measures needed for a stated reporting purpose

The scenario originally failed with `Needs implementation`. An authorized analyst can prepare a staffing inventory from recorded employee profiles and positions. The report identifies its purpose and returns only selected measures allowed for that purpose. This scenario covers internal report preparation.

```sh
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Select only measures needed for a stated reporting purpose' --repeat-each=2 --retries=0
```

Both focused runs passed. Two consecutive service runs each passed all 263 implemented scenarios with retries disabled. Both type checks and all 42 workforce package tests passed. Generation counted 72 of 335 scenarios with placeholder steps, down from 73.

## Scoped Vette review

Approved for the authorized staffing inventory in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The service requires staffing report preparation permission. The test verifies denial without that permission and isolation of source data by organization.
- The purpose allows only employee profile and recorded position counts. Requests for individual pay are omitted before querying, and an entirely unsupported selection returns an input error.
- Counts come from actual workforce records through organization-scoped queries. The report omits worker identities and deduplicates requested measures.
