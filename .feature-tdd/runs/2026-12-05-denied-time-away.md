# Review a denied time-away request

The scenario started with a placeholder failure. It now submits a time-away request, records a decline with a reason through the existing approval operation, and reads the saved decision through the employee's own-request operation.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Review a denied time-away request' --repeat-each=2 --retries=0
```

The generated service suite contains 99 implemented scenarios and 236 with placeholder steps.
Both targeted runs and both 99-case service runs passed with retries disabled.
The reusable local account scenario AUTH-022 passed twice with retries disabled against the running E2E deployment on port 3104. This was a deployment smoke check.

## Scoped Vette review

Approved for employee access to an authorized decline and its stated reason. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The scenario reads the declined status, supplied reason, decision timestamp, and original request dates from persisted service records.
- An employee with the same read permission receives no record for another employee's request. Decision creation still goes through the authorized approval operation and preserves the original submission.
- The fixture supplies an approver's reason to exercise visibility. Organization-specific review routes and appeal rules require separate coverage.
