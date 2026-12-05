# Route work when the assigned approver is unavailable

The scenario initially failed at a placeholder. It now records an organization-configured escalation route on a submitted worked shift. An administrator can identify the pending shift, unavailable approver, and route target.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Route work when the assigned approver is unavailable' --repeat-each=2 --retries=0
```

The generated service suite contains 96 implemented scenarios and 239 with placeholder steps.
Both targeted runs and both 96-case service runs passed with retries disabled. Timekeeping and service type checks and all 44 timekeeping package tests passed.

## Scoped Vette review

Approved for showing the configured route on a pending worked shift. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Route configuration and review require separate permissions. The scenario checks that a worker's submission permission cannot read the route.
- The route is tied to a worked shift through an organization-scoped foreign key and row-level security. It cannot target the worker who submitted the shift or the unavailable approver. The read only returns a route while the worked shift has no decision. The scenario verifies that completing the approval removes it from the pending view.
- The organization supplies the unavailable approver and the reassignment or escalation target. The route is available for administrative follow-up. Availability detection, routing execution, deadlines, and delegated approval authority require separate coverage.
