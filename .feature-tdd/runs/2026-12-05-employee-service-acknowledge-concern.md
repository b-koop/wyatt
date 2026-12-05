# Acknowledge a received concern

The scenario initially failed with `Needs implementation`. The designated case handler can record receipt, and the reporting employee can see the acknowledgement time and follow-up contact in their service receipt.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Acknowledge a received concern' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 179 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 156 scenarios with placeholder steps out of 335 total, down from 157.

## Scoped Vette review

Approved for acknowledgement and employee receipt in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The acknowledgement requires the designated account and its existing triage permission. Acceptance verifies that each condition is required and that another organization cannot view the case.
- The guarded update records the first timestamp and actor together. Acceptance verifies a retry preserves the timestamp. The database constraint ties both fields to the recorded receipt time.
- The employee read returns acknowledgement metadata and the next contact point. The case content stays in authorized triage reads. Verification covers delivery through the employee's service receipt.
