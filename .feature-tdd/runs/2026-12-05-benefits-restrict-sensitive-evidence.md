# Restrict access to sensitive benefit evidence

The scenario initially failed at a `Needs implementation` step. The new progress view gives authorized benefits staff the evidence ID and review status. Evidence review continues to require its own permission.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Restrict access to sensitive benefit evidence' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 144 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 191 scenarios with placeholder steps out of 335 total.

## Scoped Vette review

Approved for role-based disclosure of dependent eligibility evidence progress. Reviewed against nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The progress query selects only evidence ID and status. Exact assertions before and after review confirm the response omits declarations, review reasons, and employee identifiers.
- Each administrative view requires its own permission. The scenario checks that a progress reader cannot read the declaration, a reviewer without progress permission cannot read the progress view, and a progress reader in another organization cannot find the record.
- Employees can still read their plan and enrollment terms under the existing account checks. The service uses role and purpose to control disclosure. HIPAA applicability remains a context-specific legal determination. [HHS health plan guidance](https://www.hhs.gov/hipaa/for-professionals/privacy/guidance/health-plans/index.html)
