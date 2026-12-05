# Review expired supplier evidence

The scenario initially failed at a placeholder. It now records required insurance evidence for a supplier and shows its expiry state during a buyer review. The purchasing restriction decision remains unresolved.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Review expired supplier evidence' --repeat-each=2 --retries=0
```

The generated service suite contains 91 implemented scenarios and 244 with placeholder steps. All six buyer scenarios now have implemented steps.
Both targeted runs and both 91-case service runs passed with retries disabled. Procurement and service type checks and all 11 procurement package tests passed.

## Scoped Vette review

Approved for recording date-based supplier evidence and reporting expiry at the service boundary. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The service treats the valid-through date as inclusive and uses the UTC review date. The scenario checks evidence that expired the previous day and evidence that is still valid on its final day.
- Recording and reviewing use distinct permissions. The scenario verifies that a buyer's proposal authority alone cannot read evidence. Organization-scoped foreign keys and row-level security keep evidence attached to the same organization's supplier proposal.
- The record retains the evidence reference and required flag supplied by the organization. The review returns an unresolved restriction decision. Insurance verification, the organization's restriction policy, and restriction enforcement require separate coverage.
