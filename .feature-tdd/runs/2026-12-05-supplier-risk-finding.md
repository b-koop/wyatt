# Escalate a supplier risk finding

The scenario initially failed at a placeholder. It now records a labor-risk allegation, supporting evidence references, and the planned due-diligence assessment against an existing supplier proposal. The assigned reviewer can retrieve the pending finding.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Escalate a supplier risk finding' --repeat-each=2 --retries=0
```

The generated service suite contains 89 implemented scenarios and 246 with placeholder steps.
Both targeted runs and both 89-case service runs passed with retries disabled. Procurement and service type checks and all 11 procurement package tests passed.

## Scoped Vette review

Approved for recording an allegation and making it available to the assigned due-diligence reviewer. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Escalating and reviewing use distinct permissions. Review also requires that the finding be assigned to the requesting principal. The scenario verifies that a different principal with review permission receives no finding.
- The organization-scoped foreign key and row-level security keep the finding with an existing supplier proposal in the same organization. The insert rejects missing evidence and preserves the first finding when a caller repeats its reference.
- The response records the allegation as pending due diligence. The buyer supplies the evidence references, reviewer assignment, and assessment plan. Reviewer directory validation, evidence retrieval, notifications, and final determinations require separate coverage.
