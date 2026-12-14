# Decide a leave request

The scenario initially failed at a placeholder. The timekeeping service now records an authorized leave decision and shows the employee the decision alongside the original request dates.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Decide a leave request' --repeat-each=2 --retries=0
```

The generated service suite contains 98 implemented scenarios and 237 with placeholder steps.
Both targeted runs and both 98-case service runs passed with retries disabled. Timekeeping and service type checks and all 44 timekeeping package tests passed.

## Scoped Vette review

Approved for recording a leave decision and showing it to the requester. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The decision requires approval permission and the applicant cannot decide their own request. The scenario checks both denials. Request reads remain limited to the submitting employee.
- The tenant-scoped decision record preserves the original request. A primary key and insert-only access preserve the first decision under repeat submissions. The scenario attempts to overwrite the approval and reads back the original dates and decision.
- Approval authority is supplied by the organization's permission configuration. Leave entitlement calculations and any additional review route require separate coverage.
