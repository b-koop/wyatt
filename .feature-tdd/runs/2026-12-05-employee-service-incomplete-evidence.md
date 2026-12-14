# Continue assessment when evidence is incomplete

The scenario initially failed with `Needs implementation`. The designated handler can record information gathered and outstanding gaps while the case stays under assessment. The employee sees a request for information in the service receipt when the handler includes one.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Continue assessment when evidence is incomplete' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 181 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 154 scenarios with placeholder steps out of 335 total, down from 155.

## Scoped Vette review

Approved for recording incomplete assessments and optionally requesting information in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Recording requires triage permission, the current designated contact, and an unsuspended case. The insert locks the case row so reassignment and recusal serialize against recording. Forced organization isolation also applies to the assessment history.
- Revisions preserve each assessment and resolve timestamp ties by revision number. The acceptance test records two assessments at the same service time and verifies that the current employee request comes from the second.
- The employee receipt projects only the explicitly shared request. Acceptance verifies the exact receipt fields and reads the private assessment through authorized triage. The scenario exercises the continued-assessment branch. Delivery is verified through the service receipt.
