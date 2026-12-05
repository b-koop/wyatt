# Request time away

The scenario initially failed at a placeholder. It now saves an employee's date range under a registered organization policy and lets that employee read the pending request through the timekeeping service.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Request time away' --repeat-each=2 --retries=0
```

The generated service suite contains 97 implemented scenarios and 238 with placeholder steps.
Both targeted runs and both 97-case service runs passed with retries disabled. Timekeeping and service type checks and all 44 timekeeping package tests passed.

## Scoped Vette review

Approved for time-away request intake and employee access to pending status. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Registration, submission, and employee reading use dedicated permissions. The query requires employee ownership and the scenario verifies that another employee with read permission cannot retrieve the request.
- A tenant-scoped foreign key requires a registered policy in the same organization. Date validation rejects a reversed range. Employee-scoped request references preserve the first submission when a request is retried with changed dates. The scenario exercises each of these cases.
- Policy registration stores a reference to the applicable organization policy. Entitlement checks, approval decisions, and requests for additional information require separate coverage.
