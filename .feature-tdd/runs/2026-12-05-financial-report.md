# Prepare a financial report

The scenario began with a placeholder failure. It now prepares an on-demand report through the finance service using posted accounting entries and corrections.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Prepare a financial report' --repeat-each=2 --retries=0
```

The generated service suite contains 80 implemented scenarios and 255 with placeholder steps.
Both targeted runs and both consecutive 80-case service runs passed with retries disabled. Finance and service type checks and all 31 finance package tests passed.

## Scoped Vette review

Approved for an accounting source report in a selected recorded currency and UTC reporting period. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Report preparation and access to accounting history use distinct permissions. The scenario checks that accounting access alone cannot prepare a report and that report preparation alone returns an empty source list. The query scopes both originals and corrections to the request's organization.
- The reporting period includes both selected UTC dates. Source rows use their recorded currency and recording date. The scenario verifies exclusion of an entry in another currency and an entry recorded at midnight after the period.
- The response identifies original postings and corrections separately and retains their approval references. Correction amounts are replacement values, so the report lists source records without adding the two amounts together. Currency conversion and formal financial statements require separate coverage.
