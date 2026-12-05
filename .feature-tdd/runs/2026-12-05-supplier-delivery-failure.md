# Record supplier failure against an agreed delivery

The scenario initially failed at a placeholder. It now records a missed delivery against an existing receiving order and supplier proposal, together with the impact, supplier response, and unresolved recovery decision.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Record supplier failure against an agreed delivery' --repeat-each=2 --retries=0
```

The generated service suite contains 90 implemented scenarios and 245 with placeholder steps.
Both targeted runs and both 90-case service runs passed with retries disabled. Procurement and service type checks and all 11 procurement package tests passed.

## Scoped Vette review

Approved for recording and reading a buyer-reported missed delivery at the service boundary. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Recording and reading require separate permissions. The scenario verifies that order registration authority alone cannot record a delivery failure.
- The reported agreement date must precede the recording date in UTC. The service and database enforce the boundary. The scenario rejects a same-day report and an unknown order.
- Organization-scoped foreign keys and row-level security keep the affected order and supplier proposal in the incident's organization. The insert-only record and unique reference preserve the supplier response against repeat attempts.
- The buyer supplies the report and its impact. The service presents the recovery decision as unresolved. Verifying the contractual supplier and agreed date against an authoritative order and resolving recovery require separate coverage.
