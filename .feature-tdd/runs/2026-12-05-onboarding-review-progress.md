# Review onboarding progress

The scenario originally failed with `Needs implementation`. Authorized staff can record and review the status of required employee onboarding actions. The administrative view identifies completed, outstanding, and blocked actions in order. The employee's instructions advance past completed actions.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Review onboarding progress' --repeat-each=2 --retries=0
pnpm --filter @wyatt/onboarding typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/onboarding test
```

Both focused runs passed. Two consecutive service runs each passed all 222 implemented scenarios with retries disabled. Both type checks and all 33 onboarding package tests passed. Generation counted 113 of 335 scenarios with placeholder steps, down from 114.

## Scoped Vette review

Approved for recording and reading employee onboarding progress in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Separate permissions govern status recording and review. The write must reference a task on a prepared plan in the organization. Acceptance denies employee writes and administrative reads, rejects an unknown task number, and checks cross-organization isolation.
- Status entries are append-only. The administrative view selects the latest entry as of the query time and defaults tasks without an entry to outstanding. The scenario checks both a historical view and the three current task states.
- The employee's next action uses the same status lookup and skips completed tasks. The response carries a null next action when every task is completed.
