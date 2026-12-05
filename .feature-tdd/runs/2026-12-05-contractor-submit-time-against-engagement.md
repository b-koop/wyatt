# Submit time against an agreed engagement

The scenario initially failed at a `Needs implementation` step. The contractor can submit a dated time record within the agreed engagement period and read its review status. The assigned reviewer can approve the submission or request a correction with a reason.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Submit time against an agreed engagement' --repeat-each=2 --retries=0
pnpm --filter @wyatt/timekeeping typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/timekeeping test
```

Both targeted runs passed. Two consecutive runs of the implemented service suite each passed all 123 scenarios. All four runs used retries disabled. Both type checks and all 44 timekeeping tests passed, including PostgreSQL tests. Generation found 123 implemented service scenarios and 212 scenarios with placeholder steps.

## Scoped Vette review

Approved for contractor time submission and initial review through the agreed engagement. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The agreement constrains the contractor ID and date range. The scenario denies submissions outside the dates or from a different account, and it verifies that only the contractor can read the resulting self-service view.
- Review requires the dedicated permission and the reviewer assigned to that engagement. A distinct record keyed to the original submission stores the decision and reason without overwriting the reported minutes. The scenario exercises the correction request and rejects a repeat review.
- The review status is for contractor time administration. Compensation and payroll rules remain outside this service scenario.
