# Review a report export for disclosure risk

The scenario originally failed with `Needs implementation`. An authorized analyst can prepare a Workforce Planning export draft from supplied detailed group counts. The draft aggregates to departments, returns only department and employee count fields per row, and describes applied disclosure controls. It still requires disclosure review before release.

```sh
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Review a report export for disclosure risk' --repeat-each=2 --retries=0
```

Both focused runs passed. Two consecutive service runs each passed all 267 implemented scenarios with retries disabled. Both type checks and all 42 workforce package tests passed. Generation counted 68 of 335 scenarios with placeholder steps, down from 69.

## Scoped Vette review

Approved for preparing a Workforce Planning export draft in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Preparation requires an audience-specific export permission and a supported audience. Extra fields in the supplied records are excluded from the export rows.
- The export collapses detail to department counts and reuses the existing suppression rule after aggregation. A suppressed department is omitted and the total is withheld.
- The draft reports the controls applied, retains the disclosure review requirement, and returns only the data intended for that draft.
