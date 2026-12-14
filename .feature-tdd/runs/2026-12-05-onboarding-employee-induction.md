# Receive role-relevant induction information

The onboarding scenario originally failed with `Needs implementation`. It now covers an employer choosing the private onboarding instructions channel and preparing a role-specific first-day action. On the day before the agreed start, the linked employee retrieves the start date and first-day action through the onboarding service.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Receive role-relevant induction information' --repeat-each=2 --retries=0
```

Both focused runs passed. Two consecutive service runs each passed all 244 implemented scenarios with retries disabled. Generation counted 91 of 335 scenarios with placeholder steps, down from 92.

## Scoped Vette review

Approved for retrieval through the private onboarding instructions channel in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- An authorized employer user prepares the plan for a linked employee. The test verifies the employee reads the exact agreed start date and role-specific instructions the employer recorded.
- The day-before read uses the service clock and checks availability as the start approaches. The scenario covers pull-based delivery through existing employee onboarding instructions.
- The employee query uses the active organization and authenticated principal. The test confirms an account without the plan cannot obtain the employee's instructions.
