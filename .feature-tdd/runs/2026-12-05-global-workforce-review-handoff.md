# Recover when a local review handoff receives no response

The scenario initially failed with `Needs implementation`. The People Operations owner can set a response deadline. An unanswered task appears in that owner's overdue service queue while the proposal remains pending. The owner can reassign the task to a newly designated reviewer and set a new deadline.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Recover when a local review handoff receives no response' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 191 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 144 scenarios with placeholder steps out of 335 total, down from 145.

## Scoped Vette review

Approved for service-level overdue escalation and reassignment in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Scheduling and reassignment require intake permission and the account that recorded the proposal. Acceptance verifies the overdue queue is empty before the deadline and unavailable to a different intake account. The queue uses the service clock and current task state.
- Reassignment requires an overdue unanswered task and the current designated owner for the same jurisdiction and topic. The task update is guarded against races. Acceptance rejects an undesignated replacement and a response from the former reviewer.
- The replacement's response is visible through the service and clears the overdue task while the proposal stays pending. Escalation is delivered through the owner's service queue.
