# Complete assigned onboarding tasks

The scenario originally failed with `Needs implementation`. A linked employee can mark an outstanding action complete when their plan explicitly allows employee completion. Employee and administrator views share the same progress records. The next action advances to the remaining task.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Complete assigned onboarding tasks' --repeat-each=2 --retries=0
pnpm --filter @wyatt/onboarding typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/onboarding test
```

Both focused runs passed. Two consecutive service runs each passed all 238 implemented scenarios with retries disabled. Both type checks and all 33 onboarding package tests passed. Generation counted 97 of 335 scenarios with placeholder steps, down from 98.

## Scoped Vette review

Approved for employee self-completion and progress visibility in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Self-completion derives the employee from the authenticated account and checks the explicit designation on the prepared action. Acceptance denies completion by an unrelated account, across an organization boundary, and for an administrator-owned task.
- Progress writes serialize per action and the self-completion path requires outstanding status. Existing plans retain administrator-controlled completion until an action explicitly permits employee completion.
- Both employee and authorized administrator views show exactly one completed and one outstanding task. Employee instructions advance to the outstanding task.
