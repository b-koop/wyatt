# Request access after a role or location change

The scenario originally failed with `Needs implementation`. An employee can request a listed entitlement against an approved change. The existing reconciliation records requested entitlements and their approved work purpose and flags obsolete access for removal.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Request access after a role or location change' --repeat-each=2 --retries=0
pnpm --filter @wyatt/access typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/access test
```

Both focused runs passed. Two consecutive service runs with retries disabled each passed all 212 implemented scenarios. Both type checks and the access integration test passed. Generation counted 123 of 335 scenarios with placeholder steps, down from 124.

## Scoped Vette review

Approved for employee submission and reconciliation in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Submission is scoped to the employee, organization, effective approval, and authorized entitlement. Acceptance checks an unrelated account, another organization, and an out-of-scope entitlement.
- A shared change row lock serializes request submission with review. A unique request key deduplicates submissions. Acceptance verifies that a purpose-bound review waits for a request and records each entitlement once.
- Review continues to require the existing reviewer permission and produces an owned removal list. Acceptance verifies the current entitlement list stays intact after review. Existing changes without a work purpose continue through the original reconciliation workflow.
